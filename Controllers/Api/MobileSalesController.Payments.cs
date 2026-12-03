using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    // Payment endpoints: a paged list with method/status filters and a received/refunded
    // summary, and a detail view with invoice references and allocations.
    public sealed partial class MobileSalesController
    {
        [HttpGet("payments")]
        public async Task<IActionResult> GetPayments(
            [FromQuery] string? search,
            [FromQuery] string? method,
            [FromQuery] string? status,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesPaymentPageResponse>();
            }

            InvoicePaymentMethod? methodFilter = null;
            if (!string.IsNullOrWhiteSpace(method))
            {
                if (!TryParseEnum<InvoicePaymentMethod>(method, out var parsedMethod))
                {
                    return BadRequest(MobileApiResponse<MobileSalesPaymentPageResponse>.Fail(
                        "The payment method filter is not recognised."));
                }
                methodFilter = parsedMethod;
            }

            PaymentRecordStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<PaymentRecordStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileSalesPaymentPageResponse>.Fail(
                        "The payment status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            return await RunAsync(userId.Value, "payments", async () =>
            {
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var query = _db.Payments.AsNoTracking().Where(item => item.IsActive);
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.PaymentNumber.ToLower().Contains(lowered)
                        || item.Invoice.InvoiceNumber.ToLower().Contains(lowered)
                        || (item.Customer.FirstName + " " + item.Customer.LastName).ToLower().Contains(lowered)
                        || item.Customer.CustomerCode.ToLower().Contains(lowered)
                        || (item.ReferenceNumber != null && item.ReferenceNumber.ToLower().Contains(lowered)));
                }

                if (methodFilter.HasValue)
                {
                    query = query.Where(item => item.PaymentMethod == methodFilter.Value);
                }

                if (statusFilter.HasValue)
                {
                    query = query.Where(item => item.Status == statusFilter.Value);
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
                        item.PaymentNumber,
                        InvoiceNumber = item.Invoice.InvoiceNumber,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Customer.CustomerCode,
                        item.PaymentDate,
                        item.PaymentMethod,
                        item.Amount,
                        item.CurrencySymbol,
                        item.Status,
                        ReceivedBy = item.ReceivedByUser.FirstName + " " + item.ReceivedByUser.LastName
                    })
                    .ToListAsync(cancellationToken);

                var all = _db.Payments.AsNoTracking().Where(item => item.IsActive);
                var summary = new MobileSalesPaymentSummary
                {
                    RecordedCount = await all.CountAsync(item => item.Status == PaymentRecordStatus.Recorded, cancellationToken),
                    RefundedCount = await all.CountAsync(item => item.Status == PaymentRecordStatus.Refunded, cancellationToken),
                    TotalReceived = await all
                        .Where(item => item.Status == PaymentRecordStatus.Recorded)
                        .SumAsync(item => (decimal?)item.Amount, cancellationToken) ?? 0
                };

                var response = new MobileSalesPaymentPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Summary = summary,
                    Items = rows.Select(item => new MobileSalesPaymentListItem
                    {
                        Id = item.Id,
                        PaymentNumber = item.PaymentNumber,
                        InvoiceNumber = item.InvoiceNumber,
                        CustomerName = item.CustomerName,
                        CustomerCode = item.CustomerCode,
                        PaymentDate = item.PaymentDate.ToString("yyyy-MM-dd"),
                        PaymentMethod = item.PaymentMethod.GetDisplayName(),
                        Amount = item.Amount,
                        CurrencySymbol = item.CurrencySymbol,
                        Status = item.Status.GetDisplayName(),
                        ReceivedBy = item.ReceivedBy
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesPaymentPageResponse>.Ok("Payments loaded.", response));
            });
        }

        // A single payment with its parent invoice, customer and per-invoice allocations.
        [HttpGet("payments/{id:int}")]
        public async Task<IActionResult> GetPayment(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesPaymentDetailResponse>();
            }

            return await RunAsync(userId.Value, "payment detail", async () =>
            {
                var payment = await _db.Payments.AsNoTracking()
                    .Include(item => item.Invoice)
                    .Include(item => item.Customer)
                    .Include(item => item.ReceivedByUser)
                    .Include(item => item.CreatedByUser)
                    .FirstOrDefaultAsync(item => item.Id == id && item.IsActive, cancellationToken);

                if (payment is null)
                {
                    return NotFound(MobileApiResponse<MobileSalesPaymentDetailResponse>.Fail(
                        "That payment could not be found."));
                }

                var allocations = await _db.PaymentAllocations.AsNoTracking()
                    .Where(item => item.PaymentId == id)
                    .Select(item => new
                    {
                        item.InvoiceId,
                        item.Invoice.InvoiceNumber,
                        item.Amount
                    })
                    .ToListAsync(cancellationToken);

                var response = new MobileSalesPaymentDetailResponse
                {
                    Id = payment.Id,
                    PaymentNumber = payment.PaymentNumber,
                    PaymentDate = payment.PaymentDate.ToString("yyyy-MM-dd"),
                    Amount = payment.Amount,
                    Currency = payment.Currency,
                    CurrencySymbol = payment.CurrencySymbol,
                    PaymentMethod = payment.PaymentMethod.GetDisplayName(),
                    Status = payment.Status.GetDisplayName(),
                    ReferenceNumber = payment.ReferenceNumber,
                    Notes = payment.Notes,
                    ReceivedBy = UserName(payment.ReceivedByUser) ?? string.Empty,
                    CreatedBy = UserName(payment.CreatedByUser) ?? string.Empty,
                    CreatedAtUtc = payment.CreatedAt,
                    Invoice = payment.Invoice is null
                        ? null
                        : new MobileSalesInvoiceRef
                        {
                            Id = payment.Invoice.Id,
                            InvoiceNumber = payment.Invoice.InvoiceNumber,
                            Status = payment.Invoice.Status.GetDisplayName(),
                            GrandTotal = payment.Invoice.GrandTotal,
                            PaidAmount = payment.Invoice.PaidAmount,
                            OutstandingAmount = payment.Invoice.OutstandingAmount,
                            CurrencySymbol = payment.Invoice.CurrencySymbol
                        },
                    Customer = CustomerRef(payment.Customer),
                    Allocations = allocations.Select(item => new MobileSalesAllocationItem
                    {
                        InvoiceId = item.InvoiceId,
                        InvoiceNumber = item.InvoiceNumber,
                        Amount = item.Amount
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesPaymentDetailResponse>.Ok("Payment loaded.", response));
            });
        }
    }
}
