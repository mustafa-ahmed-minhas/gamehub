using System.Security.Claims;
using GameHub.Data;
using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Read-only dashboard feed for the mobile admin app. The figures match the
    /// MVC admin dashboard; only the JSON projection and the JWT guard differ.
    /// </summary>
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = nameof(UserRole.Admin))]
    [ApiController]
    [Route("api/mobile/dashboard")]
    [Produces("application/json")]
    public sealed class MobileDashboardController : ControllerBase
    {
        private static readonly BookingStatus[] OccupyingStatuses =
        {
            BookingStatus.Pending, BookingStatus.PendingApproval, BookingStatus.Confirmed,
            BookingStatus.CheckedIn, BookingStatus.InProgress
        };

        private readonly ApplicationDbContext _db;
        private readonly ILogger<MobileDashboardController> _logger;

        public MobileDashboardController(ApplicationDbContext db, ILogger<MobileDashboardController> logger)
        {
            _db = db;
            _logger = logger;
        }

        /// <summary>
        /// Dashboard snapshot for the given range (today/week/month): headline metrics
        /// with change vs the previous equivalent period, recent activity and today's
        /// schedule.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> Get([FromQuery] string? range, CancellationToken cancellationToken)
        {
            // The bearer token is verified by the middleware; re-check the account so a
            // deactivated administrator cannot keep using a token until it expires.
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdValue, out var userId))
            {
                return Unauthorized(MobileApiResponse<MobileDashboardResponse>.Fail(
                    "Your session is no longer valid. Please sign in again."));
            }

            var account = await _db.Users.AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => new { item.IsActive })
                .FirstOrDefaultAsync(cancellationToken);

            if (account is null || !account.IsActive)
            {
                return Unauthorized(MobileApiResponse<MobileDashboardResponse>.Fail(
                    "Your session is no longer valid. Please sign in again."));
            }

            var now = DateTime.UtcNow;
            var today = DateOnly.FromDateTime(now);
            var window = CreateWindow(range, today);
            if (window is null)
            {
                return BadRequest(MobileApiResponse<MobileDashboardResponse>.Fail(
                    "The range must be one of: today, week, month."));
            }

            try
            {
                var settings = await _db.SystemSettings.AsNoTracking()
                    .FirstOrDefaultAsync(cancellationToken);
                var currencySymbol = string.IsNullOrWhiteSpace(settings?.CurrencySymbol)
                    ? "Rs"
                    : settings!.CurrencySymbol!;

                var bookings = await CountBookingsAsync(window.Start, window.End, cancellationToken);
                var bookingsPrevious = await CountBookingsAsync(window.PreviousStart, window.PreviousEnd, cancellationToken);

                var revenue = await SumRevenueAsync(window.Start, window.End, cancellationToken);
                var revenuePrevious = await SumRevenueAsync(window.PreviousStart, window.PreviousEnd, cancellationToken);

                var playableCourts = await _db.Courts.AsNoTracking()
                    .CountAsync(item => item.IsActive
                        && item.Status != CourtStatus.Closed && item.Status != CourtStatus.Maintenance,
                        cancellationToken);

                var occupiedCourtDays = await _db.Bookings.AsNoTracking()
                    .Where(item => item.BookingDate >= window.Start && item.BookingDate <= window.End
                        && item.IsActive && OccupyingStatuses.Contains(item.Status))
                    .Select(item => new { item.CourtId, item.BookingDate })
                    .Distinct()
                    .CountAsync(cancellationToken);

                var courtsInUse = await _db.Bookings.AsNoTracking()
                    .Where(item => item.BookingDate == today && item.IsActive
                        && OccupyingStatuses.Contains(item.Status))
                    .Select(item => item.CourtId)
                    .Distinct()
                    .CountAsync(cancellationToken);

                var occupancyPercent = playableCourts == 0
                    ? 0
                    : Math.Min(100m, Math.Round(
                        (decimal)occupiedCourtDays / (playableCourts * window.PeriodDays) * 100m, 1));

                var outstandingQuery = _db.Bookings.AsNoTracking()
                    .Where(item => item.IsActive && item.BalanceAmount > 0
                        && (item.PaymentStatus == PaymentStatus.Unpaid
                            || item.PaymentStatus == PaymentStatus.PartiallyPaid));
                var pendingPaymentsCount = await outstandingQuery.CountAsync(cancellationToken);
                var pendingPaymentsAmount = await outstandingQuery
                    .SumAsync(item => (decimal?)item.BalanceAmount, cancellationToken) ?? 0;

                var response = new MobileDashboardResponse
                {
                    Range = window.Key,
                    CurrencySymbol = currencySymbol,
                    GeneratedAtUtc = now,
                    Metrics = new MobileDashboardMetrics
                    {
                        Bookings = bookings,
                        BookingsPrevious = bookingsPrevious,
                        BookingsChangePercent = ChangePercent(bookings, bookingsPrevious),
                        Revenue = revenue,
                        RevenuePrevious = revenuePrevious,
                        RevenueChangePercent = ChangePercent((double)revenue, (double)revenuePrevious),
                        OccupancyPercent = occupancyPercent,
                        CourtsInUse = courtsInUse,
                        CourtsTotal = playableCourts,
                        PeriodDays = window.PeriodDays,
                        PendingPaymentsCount = pendingPaymentsCount,
                        PendingPaymentsAmount = pendingPaymentsAmount
                    },
                    RecentActivity = await BuildRecentActivityAsync(today, currencySymbol, cancellationToken),
                    TodaySchedule = await BuildTodayScheduleAsync(today, cancellationToken)
                };

                return Ok(MobileApiResponse<MobileDashboardResponse>.Ok("Dashboard data loaded.", response));
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "Unexpected error while building the mobile dashboard for user {UserId}.", userId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<MobileDashboardResponse>.Fail(
                        "Something went wrong. Please try again later."));
            }
        }

        private Task<int> CountBookingsAsync(DateOnly start, DateOnly end, CancellationToken cancellationToken)
        {
            return _db.Bookings.AsNoTracking()
                .CountAsync(item => item.BookingDate >= start && item.BookingDate <= end
                    && item.IsActive
                    && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow,
                    cancellationToken);
        }

        private async Task<decimal> SumRevenueAsync(DateOnly start, DateOnly end, CancellationToken cancellationToken)
        {
            var startUtc = start.ToDateTime(TimeOnly.MinValue);
            var endExclusiveUtc = end.AddDays(1).ToDateTime(TimeOnly.MinValue);

            return await _db.PaymentTransactions.AsNoTracking()
                .Where(item => item.Status == PaymentTransactionStatus.Succeeded
                    && item.CompletedAt != null
                    && item.CompletedAt >= startUtc && item.CompletedAt < endExclusiveUtc)
                .SumAsync(item => (decimal?)item.Amount, cancellationToken) ?? 0;
        }

        // Merges today's booking updates, payments, pending customer requests and new
        // customers into one time-ordered feed; only the latest four items are returned.
        private async Task<IReadOnlyList<MobileDashboardActivity>> BuildRecentActivityAsync(
            DateOnly today,
            string currencySymbol,
            CancellationToken cancellationToken)
        {
            var todayStart = today.ToDateTime(TimeOnly.MinValue);
            var items = new List<MobileDashboardActivity>();

            var bookings = await _db.Bookings.AsNoTracking()
                .Where(item => item.IsActive && item.UpdatedAt != null && item.UpdatedAt >= todayStart)
                .OrderByDescending(item => item.UpdatedAt)
                .Take(4)
                .Select(item => new
                {
                    item.Status,
                    item.UpdatedAt,
                    CourtName = item.Court!.Name,
                    item.StartTime
                })
                .ToListAsync(cancellationToken);

            foreach (var booking in bookings)
            {
                var (title, tone) = booking.Status switch
                {
                    BookingStatus.Cancelled => ("Booking cancelled", "danger"),
                    BookingStatus.Completed => ("Booking completed", "success"),
                    BookingStatus.Confirmed => ("Booking confirmed", "success"),
                    BookingStatus.CheckedIn => ("Customer checked in", "success"),
                    BookingStatus.PendingApproval => ("Booking awaiting approval", "warning"),
                    _ => ("Booking updated", "warning")
                };

                items.Add(new MobileDashboardActivity
                {
                    Kind = "booking",
                    Title = title,
                    Detail = $"{booking.CourtName} · {booking.StartTime:HH:mm}",
                    OccurredAtUtc = booking.UpdatedAt!.Value,
                    Tone = tone
                });
            }

            var payments = await _db.PaymentTransactions.AsNoTracking()
                .Where(item => item.Status == PaymentTransactionStatus.Succeeded
                    && item.CompletedAt != null && item.CompletedAt >= todayStart)
                .OrderByDescending(item => item.CompletedAt)
                .Take(3)
                .Select(item => new
                {
                    item.Amount,
                    item.CompletedAt,
                    item.Customer!.FirstName,
                    item.Customer.LastName
                })
                .ToListAsync(cancellationToken);

            foreach (var payment in payments)
            {
                items.Add(new MobileDashboardActivity
                {
                    Kind = "payment",
                    Title = "Payment received",
                    Detail = $"{currencySymbol} {payment.Amount:N0} · {payment.FirstName} {payment.LastName}",
                    OccurredAtUtc = payment.CompletedAt!.Value,
                    Tone = "success"
                });
            }

            var requests = await _db.CustomerBookingRequests.AsNoTracking()
                .Where(item => item.Status == CustomerBookingRequestStatus.Pending)
                .OrderByDescending(item => item.RequestedAt)
                .Take(2)
                .Select(item => new
                {
                    item.RequestType,
                    item.RequestedAt,
                    item.Customer!.FirstName,
                    item.Customer.LastName,
                    CourtName = item.Booking!.Court!.Name
                })
                .ToListAsync(cancellationToken);

            foreach (var request in requests)
            {
                items.Add(new MobileDashboardActivity
                {
                    Kind = "request",
                    Title = request.RequestType == CustomerBookingRequestType.Cancellation
                        ? "Cancellation requested"
                        : "Reschedule requested",
                    Detail = $"{request.FirstName} {request.LastName} · {request.CourtName}",
                    OccurredAtUtc = request.RequestedAt,
                    Tone = "warning"
                });
            }

            var customers = await _db.Customers.AsNoTracking()
                .Where(item => item.IsActive && item.CreatedAt >= todayStart)
                .OrderByDescending(item => item.CreatedAt)
                .Take(2)
                .Select(item => new { item.FirstName, item.LastName, item.CreatedAt })
                .ToListAsync(cancellationToken);

            foreach (var customer in customers)
            {
                items.Add(new MobileDashboardActivity
                {
                    Kind = "customer",
                    Title = "New customer registered",
                    Detail = $"{customer.FirstName} {customer.LastName} joined today",
                    OccurredAtUtc = customer.CreatedAt,
                    Tone = "neutral"
                });
            }

            return items
                .OrderByDescending(item => item.OccurredAtUtc)
                .Take(4)
                .ToList();
        }

        private async Task<IReadOnlyList<MobileDashboardScheduleItem>> BuildTodayScheduleAsync(
            DateOnly today,
            CancellationToken cancellationToken)
        {
            var schedule = await _db.Bookings.AsNoTracking()
                .Where(item => item.BookingDate == today && item.IsActive
                    && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow)
                .OrderBy(item => item.StartTime)
                .Take(10)
                .Select(item => new
                {
                    item.StartTime,
                    CustomerFirstName = item.Customer!.FirstName,
                    CustomerLastName = item.Customer.LastName,
                    CourtName = item.Court!.Name,
                    SportName = item.Sport!.Name,
                    item.Status
                })
                .ToListAsync(cancellationToken);

            return schedule.Select(item => new MobileDashboardScheduleItem
            {
                StartTime = item.StartTime.ToString("HH:mm"),
                CustomerName = $"{item.CustomerFirstName} {item.CustomerLastName}".Trim(),
                CourtName = item.CourtName,
                SportName = item.SportName,
                Status = item.Status.GetDisplayName()
            }).ToList();
        }

        // Percentage change vs the previous window; null means "new activity with no
        // baseline" so the app can hide the delta instead of inventing one.
        private static int? ChangePercent(double current, double previous)
        {
            if (previous <= 0)
            {
                return current > 0 ? null : 0;
            }

            return (int)Math.Round((current - previous) / previous * 100);
        }

        // Resolves the requested range into current and equal-length previous windows
        // so metrics can be compared period over period.
        private static RangeWindow? CreateWindow(string? value, DateOnly today)
        {
            var key = string.IsNullOrWhiteSpace(value) ? "today" : value.Trim().ToLowerInvariant();
            var monthStart = new DateOnly(today.Year, today.Month, 1);

            return key switch
            {
                "today" => new RangeWindow(
                    "today", today, today, today.AddDays(-1), today.AddDays(-1), 1),
                "week" => new RangeWindow(
                    "week",
                    today.AddDays(-6), today,
                    today.AddDays(-13), today.AddDays(-7),
                    7),
                "month" => new RangeWindow(
                    "month",
                    monthStart, today,
                    // Same number of days as month-to-date, ending the day before the month started.
                    monthStart.AddDays(-today.Day), monthStart.AddDays(-1),
                    today.Day),
                _ => null
            };
        }

        private sealed record RangeWindow(
            string Key,
            DateOnly Start,
            DateOnly End,
            DateOnly PreviousStart,
            DateOnly PreviousEnd,
            int PeriodDays);
    }
}
