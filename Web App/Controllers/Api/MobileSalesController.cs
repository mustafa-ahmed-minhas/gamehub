using System.Security.Claims;
using GameHub.Data;
using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Entities;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Read-only Sales API for the mobile admin app. Projections use the same
    /// entities and predicates as the MVC Sales, SalesOrders, Invoices and
    /// Payments screens; only the JSON shape differs. No data is mutated.
    /// </summary>
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = nameof(UserRole.Admin))]
    [ApiController]
    [Route("api/mobile/sales")]
    [Produces("application/json")]
    public sealed partial class MobileSalesController : ControllerBase
    {
        private static readonly SalesQuotationStatus[] QuotationOpenStatuses =
        {
            SalesQuotationStatus.Draft, SalesQuotationStatus.Confirmed,
            SalesQuotationStatus.SubmittedForApproval, SalesQuotationStatus.Approved,
            SalesQuotationStatus.AcceptedByCustomer
        };

        private static readonly SalesQuotationStatus[] QuotationAcceptedStatuses =
        {
            SalesQuotationStatus.AcceptedByCustomer, SalesQuotationStatus.ConvertedToSalesOrder
        };

        private static readonly InvoiceStatus[] InvoiceOutstandingStatuses =
        {
            InvoiceStatus.Issued, InvoiceStatus.PartiallyPaid, InvoiceStatus.Overdue
        };

        private static readonly InvoiceStatus[] InvoiceBookedStatuses =
        {
            InvoiceStatus.SubmittedForApproval, InvoiceStatus.Approved, InvoiceStatus.Issued,
            InvoiceStatus.PartiallyPaid, InvoiceStatus.Paid, InvoiceStatus.Overdue
        };

        private readonly ApplicationDbContext _db;
        private readonly ILogger<MobileSalesController> _logger;

        public MobileSalesController(ApplicationDbContext db, ILogger<MobileSalesController> logger)
        {
            _db = db;
            _logger = logger;
        }

        /// <summary>
        /// Sales home tab in one call: quotation, order, invoice and payment KPIs plus
        /// the five most recent documents of each type.
        /// </summary>
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview(CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesOverviewResponse>();
            }

            return await RunAsync(userId.Value, "sales overview", async () =>
            {
                var now = DateTime.UtcNow;
                var today = DateOnly.FromDateTime(now);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var quotations = _db.SalesQuotations.AsNoTracking();
                var orders = _db.SalesOrders.AsNoTracking().Where(item => item.IsActive);
                var invoices = _db.SalesInvoices.AsNoTracking().Where(item => item.IsActive);
                var payments = _db.Payments.AsNoTracking().Where(item => item.IsActive);

                var openQuotations = await quotations
                    .CountAsync(item => QuotationOpenStatuses.Contains(item.Status), cancellationToken);
                var expiringSoon = await quotations
                    .CountAsync(item =>
                        (item.Status == SalesQuotationStatus.SubmittedForApproval || item.Status == SalesQuotationStatus.Approved)
                        && item.ValidUntil >= today
                        && item.ValidUntil <= today.AddDays(2), cancellationToken);
                var totalQuotedValue = await quotations
                    .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0;
                var acceptedQuotationValue = await quotations
                    .Where(item => QuotationAcceptedStatuses.Contains(item.Status))
                    .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0;

                var openOrders = await orders
                    .CountAsync(item => item.Status != SalesOrderStatus.Closed && item.Status != SalesOrderStatus.Cancelled, cancellationToken);
                var readyForInvoice = await orders
                    .CountAsync(item => item.Status == SalesOrderStatus.ReadyForInvoice, cancellationToken);
                var totalOrderValue = await orders
                    .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0;

                var unpaidInvoices = await invoices
                    .CountAsync(item => InvoiceOutstandingStatuses.Contains(item.Status) && item.OutstandingAmount > 0, cancellationToken);
                var overdueInvoices = await invoices
                    .CountAsync(item => InvoiceOutstandingStatuses.Contains(item.Status)
                        && item.OutstandingAmount > 0 && item.DueDate < today, cancellationToken);
                var totalInvoiced = await invoices
                    .Where(item => InvoiceBookedStatuses.Contains(item.Status))
                    .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0;
                var invoiceOutstanding = await invoices
                    .Where(item => InvoiceOutstandingStatuses.Contains(item.Status) && item.OutstandingAmount > 0)
                    .SumAsync(item => (decimal?)item.OutstandingAmount, cancellationToken) ?? 0;
                var totalReceived = await payments
                    .SumAsync(item => (decimal?)item.Amount, cancellationToken) ?? 0;

                var recentQuotationRows = await quotations
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.QuotationNumber,
                        CustomerName = item.Customer != null
                            ? item.Customer.FirstName + " " + item.Customer.LastName
                            : (item.Opportunity != null ? item.Opportunity.Lead.CustomerName : string.Empty),
                        item.Status,
                        item.ValidUntil,
                        item.GrandTotal,
                        item.CurrencySymbol,
                        item.QuotationDate
                    })
                    .ToListAsync(cancellationToken);

                var recentOrderRows = await orders
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.SalesOrderNumber,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Status,
                        item.GrandTotal,
                        item.CurrencySymbol,
                        item.OrderDate
                    })
                    .ToListAsync(cancellationToken);

                var recentInvoiceRows = await invoices
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.InvoiceNumber,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Status,
                        item.GrandTotal,
                        item.CurrencySymbol,
                        item.InvoiceDate,
                        item.DueDate,
                        item.OutstandingAmount
                    })
                    .ToListAsync(cancellationToken);

                var recentPaymentRows = await payments
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.PaymentNumber,
                        CustomerName = item.Customer.FirstName + " " + item.Customer.LastName,
                        item.Status,
                        item.Amount,
                        item.CurrencySymbol,
                        item.PaymentDate
                    })
                    .ToListAsync(cancellationToken);

                var response = new MobileSalesOverviewResponse
                {
                    CurrencySymbol = currencySymbol,
                    GeneratedAtUtc = now,
                    Metrics = new MobileSalesMetrics
                    {
                        OpenQuotations = openQuotations,
                        QuotationsExpiringSoon = expiringSoon,
                        TotalQuotedValue = totalQuotedValue,
                        AcceptedQuotationValue = acceptedQuotationValue,
                        OpenSalesOrders = openOrders,
                        OrdersReadyForInvoice = readyForInvoice,
                        TotalOrderValue = totalOrderValue,
                        UnpaidInvoices = unpaidInvoices,
                        OverdueInvoices = overdueInvoices,
                        TotalInvoiced = totalInvoiced,
                        InvoiceOutstanding = invoiceOutstanding,
                        TotalReceived = totalReceived
                    },
                    RecentQuotations = recentQuotationRows.Select(item => new MobileSalesRecentDocument
                    {
                        Id = item.Id,
                        Number = item.QuotationNumber,
                        CustomerName = item.CustomerName,
                        Status = QuotationStatusLabel(item.Status, item.ValidUntil, today),
                        Amount = item.GrandTotal,
                        CurrencySymbol = item.CurrencySymbol,
                        Date = item.QuotationDate.ToString("yyyy-MM-dd")
                    }).ToList(),
                    RecentOrders = recentOrderRows.Select(item => new MobileSalesRecentDocument
                    {
                        Id = item.Id,
                        Number = item.SalesOrderNumber,
                        CustomerName = item.CustomerName,
                        Status = item.Status.GetDisplayName(),
                        Amount = item.GrandTotal,
                        CurrencySymbol = item.CurrencySymbol,
                        Date = item.OrderDate.ToString("yyyy-MM-dd")
                    }).ToList(),
                    RecentInvoices = recentInvoiceRows.Select(item => new MobileSalesRecentDocument
                    {
                        Id = item.Id,
                        Number = item.InvoiceNumber,
                        CustomerName = item.CustomerName,
                        Status = InvoiceStatusLabel(item.Status, item.DueDate, item.OutstandingAmount, today),
                        Amount = item.GrandTotal,
                        CurrencySymbol = item.CurrencySymbol,
                        Date = item.InvoiceDate.ToString("yyyy-MM-dd")
                    }).ToList(),
                    RecentPayments = recentPaymentRows.Select(item => new MobileSalesRecentDocument
                    {
                        Id = item.Id,
                        Number = item.PaymentNumber,
                        CustomerName = item.CustomerName,
                        Status = item.Status.GetDisplayName(),
                        Amount = item.Amount,
                        CurrencySymbol = item.CurrencySymbol,
                        Date = item.PaymentDate.ToString("yyyy-MM-dd")
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesOverviewResponse>.Ok("Sales overview loaded.", response));
            });
        }

        // Re-reads the token's user so an account deactivated after sign-in loses API access
        // immediately instead of waiting for the token to expire.
        private async Task<int?> ResolveActiveUserIdAsync(CancellationToken cancellationToken)
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdValue, out var userId))
            {
                return null;
            }

            var isActive = await _db.Users.AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => item.IsActive)
                .FirstOrDefaultAsync(cancellationToken);

            return isActive ? userId : null;
        }

        // Wraps each endpoint body so unexpected failures become the standard JSON error
        // envelope (client cancellations still propagate).
        private async Task<IActionResult> RunAsync(int userId, string operation, Func<Task<IActionResult>> work)
        {
            try
            {
                return await work();
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception,
                    "Unexpected error while loading mobile Sales {Operation} for user {UserId}.",
                    operation, userId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<object>.Fail("Something went wrong. Please try again later."));
            }
        }

        private IActionResult SessionExpired<T>() =>
            Unauthorized(MobileApiResponse<T>.Fail(
                "Your session is no longer valid. Please sign in again."));

        private async Task<string> GetCurrencySymbolAsync(CancellationToken cancellationToken)
        {
            var settings = await _db.SystemSettings.AsNoTracking()
                .FirstOrDefaultAsync(cancellationToken);
            return string.IsNullOrWhiteSpace(settings?.CurrencySymbol)
                ? "Rs"
                : settings!.CurrencySymbol!;
        }

        // Only the page sizes the mobile app offers are accepted; anything else falls back to 10.
        private static (int Page, int PageSize) NormalizePage(int page, int pageSize)
        {
            var normalizedSize = pageSize is 10 or 25 or 50 ? pageSize : 10;
            return (Math.Max(page, 1), normalizedSize);
        }

        private static string? NormalizeSearch(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
        }

        // Case-insensitive parse that also rejects numeric strings and undefined values.
        private static bool TryParseEnum<TEnum>(string? value, out TEnum result)
            where TEnum : struct, Enum
        {
            result = default;
            return !string.IsNullOrWhiteSpace(value)
                && Enum.TryParse(value, true, out result)
                && Enum.IsDefined(result);
        }

        private static string? UserName(User? user) =>
            user is null ? null : $"{user.FirstName} {user.LastName}".Trim();

        private static string CustomerName(Customer? customer) =>
            customer is null ? string.Empty : $"{customer.FirstName} {customer.LastName}".Trim();

        private static MobileSalesCustomerRef? CustomerRef(Customer? customer) =>
            customer is null
                ? null
                : new MobileSalesCustomerRef
                {
                    Id = customer.Id,
                    Name = CustomerName(customer),
                    Code = customer.CustomerCode,
                    OrganizationName = customer.OrganizationName,
                    Email = customer.Email,
                    Phone = customer.PrimaryPhone
                };

        // Quotations past their validity date are surfaced as "Expired" even though their
        // stored status has not changed, matching the MVC list.
        private static string QuotationStatusLabel(SalesQuotationStatus status, DateOnly validUntil, DateOnly today) =>
            (status is SalesQuotationStatus.SubmittedForApproval or SalesQuotationStatus.Approved)
                && validUntil < today
                ? "Expired"
                : status.GetDisplayName();

        // Issued/partially paid invoices past their due date with money still owed are shown
        // as "Overdue" without modifying the stored status, matching the MVC list.
        private static string InvoiceStatusLabel(InvoiceStatus status, DateOnly dueDate, decimal outstanding, DateOnly today) =>
            (status is InvoiceStatus.Issued or InvoiceStatus.PartiallyPaid)
                && dueDate < today && outstanding > 0
                ? "Overdue"
                : status.GetDisplayName();

        // Shared projection so quotation, order and invoice details expose line items in the
        // same JSON shape (service date/times only apply to booking-derived lines).
        private static MobileSalesLineItem MapLine(
            int lineNumber,
            SalesItemType itemType,
            string description,
            decimal quantity,
            string unitOfMeasure,
            decimal unitPrice,
            decimal discountPercentage,
            decimal discountAmount,
            decimal taxPercentage,
            decimal taxAmount,
            decimal lineSubtotal,
            decimal lineTotal,
            DateOnly? serviceDate = null,
            TimeOnly? startTime = null,
            TimeOnly? endTime = null) =>
            new()
            {
                LineNumber = lineNumber,
                ItemType = itemType.GetDisplayName(),
                Description = description,
                Quantity = quantity,
                UnitOfMeasure = unitOfMeasure,
                UnitPrice = unitPrice,
                DiscountPercentage = discountPercentage,
                DiscountAmount = discountAmount,
                TaxPercentage = taxPercentage,
                TaxAmount = taxAmount,
                LineSubtotal = lineSubtotal,
                LineTotal = lineTotal,
                ServiceDate = serviceDate?.ToString("yyyy-MM-dd"),
                StartTime = startTime?.ToString("HH:mm"),
                EndTime = endTime?.ToString("HH:mm")
            };
    }
}
