using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    // Invoice endpoints: a paged list with status/source filters and receivables summary,
    // and a detail view including line items and recorded payments.
    public sealed partial class MobileSalesController
    {
        [HttpGet("invoices")]
        public async Task<IActionResult> GetInvoices(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] string? sourceType,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesInvoicePageResponse>();
            }

            InvoiceStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<InvoiceStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileSalesInvoicePageResponse>.Fail(
                        "The invoice status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            InvoiceSourceType? sourceFilter = null;
            if (!string.IsNullOrWhiteSpace(sourceType))
            {
                if (!TryParseEnum<InvoiceSourceType>(sourceType, out var parsedSource))
                {
                    return BadRequest(MobileApiResponse<MobileSalesInvoicePageResponse>.Fail(
                        "The invoice source filter is not recognised."));
                }
                sourceFilter = parsedSource;
            }

            return await RunAsync(userId.Value, "invoices", async () =>
            {
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var query = _db.SalesInvoices.AsNoTracking().Where(item => item.IsActive);
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.InvoiceNumber.ToLower().Contains(lowered)
                        || (item.Subject != null && item.Subject.ToLower().Contains(lowered))
                        || item.Customer.CustomerCode.ToLower().Contains(lowered)
                        || (item.Customer.FirstName + " " + item.Customer.LastName).ToLower().Contains(lowered)
                        || (item.SalesOrder != null && item.SalesOrder.SalesOrderNumber.ToLower().Contains(lowered)));
                }

                if (statusFilter.HasValue)
                {
                    var selected = statusFilter.Value;
                    if (selected == InvoiceStatus.Overdue)
                    {
                        query = query.Where(item => item.Status == InvoiceStatus.Overdue
                            || ((item.Status == InvoiceStatus.Issued || item.Status == InvoiceStatus.PartiallyPaid)
                                && item.DueDate < today && item.OutstandingAmount > 0));
                    }
                    else
                    {
                        query = query.Where(item => item.Status == selected);
                    }
                }

                if (sourceFilter.HasValue)
                {
                    query = query.Where(item => item.SourceType == sourceFilter.Value);
                }

                var totalRecords = await query.CountAsync(cancellationToken);
                var totalPages = Math.Max(1, (int)Math.Ceiling(totalRecords / (double)size));
                currentPage = Math.Min(currentPage, totalPages);

                var rows = await query
                    .OrderByDescending(item => item.CreatedAt)
                    .Skip((currentPage - 1) * size)
                    .Take(size)
                    .Select(item => new
                    {
                        item.Id,
                        item.InvoiceNumber,
                        item.Subject,
                        item.SourceType,
                        SalesOrderNumber = item.SalesOrder != null ? item.SalesOrder.SalesOrderNumber : null,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Customer.CustomerCode,
                        item.InvoiceDate,
                        item.DueDate,
                        item.GrandTotal,
                        item.PaidAmount,
                        item.OutstandingAmount,
                        item.Status,
                        item.CurrencySymbol
                    })
                    .ToListAsync(cancellationToken);

                var all = _db.SalesInvoices.AsNoTracking().Where(item => item.IsActive);
                var summary = new MobileSalesInvoiceSummary
                {
                    DraftCount = await all.CountAsync(item => item.Status == InvoiceStatus.Draft, cancellationToken),
                    OutstandingInvoiceCount = await all.CountAsync(item =>
                        InvoiceOutstandingStatuses.Contains(item.Status) && item.OutstandingAmount > 0, cancellationToken),
                    OverdueCount = await all.CountAsync(item =>
                        (item.Status == InvoiceStatus.Overdue
                            || ((item.Status == InvoiceStatus.Issued || item.Status == InvoiceStatus.PartiallyPaid)
                                && item.DueDate < today))
                        && item.OutstandingAmount > 0, cancellationToken),
                    TotalInvoiced = await all
                        .Where(item => InvoiceBookedStatuses.Contains(item.Status))
                        .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0,
                    OutstandingAmount = await all
                        .Where(item => InvoiceOutstandingStatuses.Contains(item.Status) && item.OutstandingAmount > 0)
                        .SumAsync(item => (decimal?)item.OutstandingAmount, cancellationToken) ?? 0,
                    TotalPaid = await all
                        .Where(item => InvoiceBookedStatuses.Contains(item.Status))
                        .SumAsync(item => (decimal?)item.PaidAmount, cancellationToken) ?? 0
                };

                var response = new MobileSalesInvoicePageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Summary = summary,
                    Items = rows.Select(item => new MobileSalesInvoiceListItem
                    {
                        Id = item.Id,
                        InvoiceNumber = item.InvoiceNumber,
                        Subject = item.Subject,
                        SourceType = item.SourceType.GetDisplayName(),
                        SalesOrderNumber = item.SalesOrderNumber,
                        CustomerName = item.CustomerName,
                        CustomerCode = item.CustomerCode,
                        InvoiceDate = item.InvoiceDate.ToString("yyyy-MM-dd"),
                        DueDate = item.DueDate.ToString("yyyy-MM-dd"),
                        GrandTotal = item.GrandTotal,
                        PaidAmount = item.PaidAmount,
                        OutstandingAmount = item.OutstandingAmount,
                        Status = InvoiceStatusLabel(item.Status, item.DueDate, item.OutstandingAmount, today),
                        CurrencySymbol = item.CurrencySymbol
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesInvoicePageResponse>.Ok("Invoices loaded.", response));
            });
        }

        // A single invoice with customer, source links, line items and its payment history.
        [HttpGet("invoices/{id:int}")]
        public async Task<IActionResult> GetInvoice(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesInvoiceDetailResponse>();
            }

            return await RunAsync(userId.Value, "invoice detail", async () =>
            {
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var invoice = await _db.SalesInvoices.AsNoTracking()
                    .Include(item => item.Customer)
                    .Include(item => item.SalesOrder)
                    .Include(item => item.SalesQuotation)
                    .Include(item => item.Opportunity)
                    .Include(item => item.AssignedToUser)
                    .Include(item => item.Items)
                    .FirstOrDefaultAsync(item => item.Id == id && item.IsActive, cancellationToken);

                if (invoice is null)
                {
                    return NotFound(MobileApiResponse<MobileSalesInvoiceDetailResponse>.Fail(
                        "That invoice could not be found."));
                }

                var paymentRows = await _db.Payments.AsNoTracking()
                    .Where(item => item.InvoiceId == id && item.IsActive)
                    .OrderByDescending(item => item.PaymentDate)
                    .Select(item => new
                    {
                        item.Id,
                        item.PaymentNumber,
                        item.PaymentDate,
                        item.Amount,
                        item.PaymentMethod,
                        item.Status,
                        item.ReferenceNumber
                    })
                    .ToListAsync(cancellationToken);

                var response = new MobileSalesInvoiceDetailResponse
                {
                    Id = invoice.Id,
                    InvoiceNumber = invoice.InvoiceNumber,
                    Subject = invoice.Subject,
                    Status = InvoiceStatusLabel(invoice.Status, invoice.DueDate, invoice.OutstandingAmount, today),
                    SourceType = invoice.SourceType.GetDisplayName(),
                    InvoiceDate = invoice.InvoiceDate.ToString("yyyy-MM-dd"),
                    DueDate = invoice.DueDate.ToString("yyyy-MM-dd"),
                    Customer = CustomerRef(invoice.Customer),
                    SalesOrderId = invoice.SalesOrderId,
                    SalesOrderNumber = invoice.SalesOrder?.SalesOrderNumber,
                    SalesQuotationId = invoice.SalesQuotationId,
                    SalesQuotationNumber = invoice.SalesQuotation?.QuotationNumber,
                    Opportunity = invoice.Opportunity is null
                        ? null
                        : new MobileSalesOpportunityRef
                        {
                            Id = invoice.Opportunity.Id,
                            Number = invoice.Opportunity.OpportunityNumber,
                            Name = invoice.Opportunity.Name,
                            Stage = invoice.Opportunity.Stage.GetDisplayName()
                        },
                    Owner = UserName(invoice.AssignedToUser),
                    Currency = invoice.Currency,
                    CurrencySymbol = invoice.CurrencySymbol,
                    Subtotal = invoice.Subtotal,
                    DiscountTotal = invoice.DiscountTotal,
                    TaxTotal = invoice.TaxTotal,
                    AdjustmentAmount = invoice.AdjustmentAmount,
                    GrandTotal = invoice.GrandTotal,
                    PaidAmount = invoice.PaidAmount,
                    OutstandingAmount = invoice.OutstandingAmount,
                    BillingAddress = invoice.BillingAddress,
                    PaymentTerms = invoice.PaymentTerms,
                    CustomerPurchaseOrderNumber = invoice.CustomerPurchaseOrderNumber,
                    CustomerReference = invoice.CustomerReference,
                    TermsAndConditions = invoice.TermsAndConditions,
                    CustomerNotes = invoice.CustomerNotes,
                    InternalNotes = invoice.InternalNotes,
                    RejectionReason = invoice.RejectionReason,
                    CancellationReason = invoice.CancellationReason,
                    VoidReason = invoice.VoidReason,
                    RevisionNumber = invoice.RevisionNumber,
                    IssuedAtUtc = invoice.IssuedAt,
                    VoidedAtUtc = invoice.VoidedAt,
                    CreatedAtUtc = invoice.CreatedAt,
                    Items = invoice.Items
                        .OrderBy(item => item.DisplayOrder)
                        .Select(item => MapLine(
                            item.LineNumber, item.ItemType, item.Description, item.Quantity,
                            item.UnitOfMeasure, item.UnitPrice, item.DiscountPercentage,
                            item.DiscountAmount, item.TaxPercentage, item.TaxAmount,
                            item.LineSubtotal, item.LineTotal,
                            item.ServiceDate, item.StartTime, item.EndTime))
                        .ToList(),
                    Payments = paymentRows.Select(item => new MobileSalesPaymentRef
                    {
                        Id = item.Id,
                        PaymentNumber = item.PaymentNumber,
                        PaymentDate = item.PaymentDate.ToString("yyyy-MM-dd"),
                        Amount = item.Amount,
                        PaymentMethod = item.PaymentMethod.GetDisplayName(),
                        Status = item.Status.GetDisplayName(),
                        ReferenceNumber = item.ReferenceNumber
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesInvoiceDetailResponse>.Ok("Invoice loaded.", response));
            });
        }
    }
}
