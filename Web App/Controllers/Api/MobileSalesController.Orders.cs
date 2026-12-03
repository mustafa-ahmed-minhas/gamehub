using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    // Sales order endpoints: a paged list with status and invoice-state filters plus
    // summary figures, and a detail view with customer, source links and line items.
    public sealed partial class MobileSalesController
    {
        [HttpGet("orders")]
        public async Task<IActionResult> GetSalesOrders(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] string? invoiceState,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesOrderPageResponse>();
            }

            SalesOrderStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<SalesOrderStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileSalesOrderPageResponse>.Fail(
                        "The sales order status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            var invoiceFilter = NormalizeSearch(invoiceState)?.ToLowerInvariant();
            if (invoiceFilter is not null and not ("not-created" or "ready" or "created"))
            {
                return BadRequest(MobileApiResponse<MobileSalesOrderPageResponse>.Fail(
                    "The invoice state filter is not recognised."));
            }

            return await RunAsync(userId.Value, "sales orders", async () =>
            {
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var query = _db.SalesOrders.AsNoTracking().Where(item => item.IsActive);
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.SalesOrderNumber.ToLower().Contains(lowered)
                        || (item.SalesQuotation != null && item.SalesQuotation.QuotationNumber.ToLower().Contains(lowered))
                        || (item.Subject != null && item.Subject.ToLower().Contains(lowered))
                        || (item.CustomerReference != null && item.CustomerReference.ToLower().Contains(lowered))
                        || (item.CustomerPurchaseOrderNumber != null && item.CustomerPurchaseOrderNumber.ToLower().Contains(lowered))
                        || item.Customer.CustomerCode.ToLower().Contains(lowered)
                        || (item.Customer.FirstName + " " + item.Customer.LastName).ToLower().Contains(lowered)
                        || (item.Opportunity != null && item.Opportunity.Name.ToLower().Contains(lowered)));
                }

                if (statusFilter.HasValue)
                {
                    query = query.Where(item => item.Status == statusFilter.Value);
                }

                query = invoiceFilter switch
                {
                    "not-created" => query.Where(item => !item.InvoiceCreated && item.Status != SalesOrderStatus.ReadyForInvoice),
                    "ready" => query.Where(item => !item.InvoiceCreated && item.Status == SalesOrderStatus.ReadyForInvoice),
                    "created" => query.Where(item => item.InvoiceCreated),
                    _ => query
                };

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
                        item.SalesOrderNumber,
                        item.Subject,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Customer.CustomerCode,
                        item.Customer.OrganizationName,
                        item.OrderDate,
                        item.ServiceStartDate,
                        item.ServiceEndDate,
                        item.Status,
                        item.GrandTotal,
                        item.CurrencySymbol,
                        item.InvoiceCreated,
                        QuotationNumber = item.SalesQuotation != null ? item.SalesQuotation.QuotationNumber : null,
                        OpportunityNumber = item.Opportunity != null ? item.Opportunity.OpportunityNumber : null,
                        item.SourceType,
                        Owner = item.AssignedToUser == null
                            ? null
                            : item.AssignedToUser.FirstName + " " + item.AssignedToUser.LastName
                    })
                    .ToListAsync(cancellationToken);

                var all = _db.SalesOrders.AsNoTracking().Where(item => item.IsActive);
                var summary = new MobileSalesOrderSummary
                {
                    DraftCount = await all.CountAsync(item => item.Status == SalesOrderStatus.Draft, cancellationToken),
                    InProgressCount = await all.CountAsync(item =>
                        item.Status == SalesOrderStatus.Confirmed || item.Status == SalesOrderStatus.InProgress, cancellationToken),
                    ReadyForInvoiceCount = await all.CountAsync(item => item.Status == SalesOrderStatus.ReadyForInvoice, cancellationToken),
                    TotalOrderValue = await all.SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0
                };

                var response = new MobileSalesOrderPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Summary = summary,
                    Items = rows.Select(item => new MobileSalesOrderListItem
                    {
                        Id = item.Id,
                        SalesOrderNumber = item.SalesOrderNumber,
                        Subject = item.Subject,
                        CustomerName = item.CustomerName,
                        CustomerCode = item.CustomerCode,
                        OrganizationName = item.OrganizationName,
                        OrderDate = item.OrderDate.ToString("yyyy-MM-dd"),
                        ServiceStartDate = item.ServiceStartDate?.ToString("yyyy-MM-dd"),
                        ServiceEndDate = item.ServiceEndDate?.ToString("yyyy-MM-dd"),
                        Status = item.Status.GetDisplayName(),
                        GrandTotal = item.GrandTotal,
                        CurrencySymbol = item.CurrencySymbol,
                        InvoiceCreated = item.InvoiceCreated,
                        QuotationNumber = item.QuotationNumber,
                        OpportunityNumber = item.OpportunityNumber,
                        SourceType = item.SourceType,
                        Owner = item.Owner
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesOrderPageResponse>.Ok("Sales orders loaded.", response));
            });
        }

        // A single sales order with customer, quotation/opportunity links and line items.
        [HttpGet("orders/{id:int}")]
        public async Task<IActionResult> GetSalesOrder(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesOrderDetailResponse>();
            }

            return await RunAsync(userId.Value, "sales order detail", async () =>
            {
                var order = await _db.SalesOrders.AsNoTracking()
                    .Include(item => item.Customer)
                    .Include(item => item.SalesQuotation)
                    .Include(item => item.Opportunity)
                    .Include(item => item.AssignedToUser)
                    .Include(item => item.Items)
                    .FirstOrDefaultAsync(item => item.Id == id && item.IsActive, cancellationToken);

                if (order is null)
                {
                    return NotFound(MobileApiResponse<MobileSalesOrderDetailResponse>.Fail(
                        "That sales order could not be found."));
                }

                string? invoiceNumber = null;
                if (order.InvoiceId.HasValue)
                {
                    invoiceNumber = await _db.SalesInvoices.AsNoTracking()
                        .Where(item => item.Id == order.InvoiceId.Value)
                        .Select(item => item.InvoiceNumber)
                        .FirstOrDefaultAsync(cancellationToken);
                }

                var response = new MobileSalesOrderDetailResponse
                {
                    Id = order.Id,
                    SalesOrderNumber = order.SalesOrderNumber,
                    Subject = order.Subject,
                    Status = order.Status.GetDisplayName(),
                    OrderDate = order.OrderDate.ToString("yyyy-MM-dd"),
                    ServiceStartDate = order.ServiceStartDate?.ToString("yyyy-MM-dd"),
                    ServiceEndDate = order.ServiceEndDate?.ToString("yyyy-MM-dd"),
                    Customer = CustomerRef(order.Customer),
                    QuotationId = order.SalesQuotationId,
                    QuotationNumber = order.SalesQuotation?.QuotationNumber,
                    Opportunity = order.Opportunity is null
                        ? null
                        : new MobileSalesOpportunityRef
                        {
                            Id = order.Opportunity.Id,
                            Number = order.Opportunity.OpportunityNumber,
                            Name = order.Opportunity.Name,
                            Stage = order.Opportunity.Stage.GetDisplayName()
                        },
                    InvoiceId = order.InvoiceId,
                    InvoiceNumber = invoiceNumber,
                    InvoiceCreated = order.InvoiceCreated,
                    SourceType = order.SourceType,
                    Owner = UserName(order.AssignedToUser),
                    Currency = order.Currency,
                    CurrencySymbol = order.CurrencySymbol,
                    Subtotal = order.Subtotal,
                    DiscountTotal = order.DiscountTotal,
                    TaxTotal = order.TaxTotal,
                    GrandTotal = order.GrandTotal,
                    CustomerPurchaseOrderNumber = order.CustomerPurchaseOrderNumber,
                    CustomerReference = order.CustomerReference,
                    TermsAndConditions = order.TermsAndConditions,
                    CustomerNotes = order.CustomerNotes,
                    InternalNotes = order.InternalNotes,
                    CancellationReason = order.CancellationReason,
                    RevisionNumber = order.RevisionNumber,
                    ConfirmedAtUtc = order.ConfirmedAt,
                    FulfilledAtUtc = order.FulfilledAt,
                    CancelledAtUtc = order.CancelledAt,
                    CreatedAtUtc = order.CreatedAt,
                    Items = order.Items
                        .OrderBy(item => item.DisplayOrder)
                        .Select(item => MapLine(
                            item.LineNumber, item.ItemType, item.Description, item.Quantity,
                            item.UnitOfMeasure, item.UnitPrice, item.DiscountPercentage,
                            item.DiscountAmount, item.TaxPercentage, item.TaxAmount,
                            item.LineSubtotal, item.LineTotal,
                            item.ServiceDate, item.StartTime, item.EndTime))
                        .ToList()
                };

                return Ok(MobileApiResponse<MobileSalesOrderDetailResponse>.Ok("Sales order loaded.", response));
            });
        }
    }
}
