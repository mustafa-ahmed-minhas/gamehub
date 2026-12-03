using System.Security.Claims;
using GameHub.Data;
using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Entities;
using GameHub.Models.Enums;
using GameHub.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Read-only Bookings feed for the mobile admin app. The figures reuse the same
    /// predicates as the MVC Bookings index and the admin dashboard; only the JSON
    /// projection and the JWT guard differ. Grouped (multi-court / multi-slot) checkouts
    /// are aggregated into one unit so BookingGroup relationships are preserved. No data
    /// is mutated.
    /// </summary>
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = nameof(UserRole.Admin))]
    [ApiController]
    [Route("api/mobile/bookings")]
    [Produces("application/json")]
    public sealed class MobileBookingsController : ControllerBase
    {
        // A court is treated as busy while a booking is in any of these states, matching
        // BookingsController.BlockingStatuses and the dashboard occupancy calculation.
        private static readonly BookingStatus[] BlockingStatuses =
        {
            BookingStatus.Pending, BookingStatus.PendingApproval, BookingStatus.Confirmed,
            BookingStatus.CheckedIn, BookingStatus.InProgress
        };

        private readonly ApplicationDbContext _db;
        private readonly IBookingApprovalNotifier _approvalNotifier;
        private readonly ILogger<MobileBookingsController> _logger;

        public MobileBookingsController(
            ApplicationDbContext db,
            IBookingApprovalNotifier approvalNotifier,
            ILogger<MobileBookingsController> logger)
        {
            _db = db;
            _approvalNotifier = approvalNotifier;
            _logger = logger;
        }

        /// <summary>
        /// KPI snapshot for the Bookings home tab: today's counts, revenue, occupancy,
        /// pending approvals/refunds, outstanding balances and a short today schedule.
        /// </summary>
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview(CancellationToken cancellationToken)
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdValue, out var userId))
            {
                return SessionExpired();
            }

            var isActive = await _db.Users.AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => item.IsActive)
                .FirstOrDefaultAsync(cancellationToken);
            if (!isActive)
            {
                return SessionExpired();
            }

            try
            {
                var now = DateTime.UtcNow;
                var today = DateOnly.FromDateTime(now);

                var settings = await _db.SystemSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
                var currencySymbol = string.IsNullOrWhiteSpace(settings?.CurrencySymbol)
                    ? "Rs"
                    : settings!.CurrencySymbol!;

                var bookings = _db.Bookings.AsNoTracking();

                var todaysBookings = await bookings.CountAsync(item =>
                    item.BookingDate == today && item.IsActive
                    && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow,
                    cancellationToken);
                var upcomingConfirmed = await bookings.CountAsync(item =>
                    item.IsActive && item.Status == BookingStatus.Confirmed && item.BookingDate >= today,
                    cancellationToken);
                var pendingAction = await bookings.CountAsync(item =>
                    item.IsActive
                    && (item.Status == BookingStatus.Pending || item.Status == BookingStatus.PendingApproval),
                    cancellationToken);
                var inProgress = await bookings.CountAsync(item =>
                    item.IsActive
                    && (item.Status == BookingStatus.InProgress || item.Status == BookingStatus.CheckedIn),
                    cancellationToken);
                var completedToday = await bookings.CountAsync(item =>
                    item.IsActive && item.Status == BookingStatus.Completed && item.BookingDate == today,
                    cancellationToken);
                var cancelledLast7Days = await bookings.CountAsync(item =>
                    item.IsActive && item.Status == BookingStatus.Cancelled && item.BookingDate >= today.AddDays(-7),
                    cancellationToken);

                var todaysRevenue = await _db.PaymentTransactions.AsNoTracking()
                    .Where(item => item.Status == PaymentTransactionStatus.Succeeded
                        && item.CompletedAt != null && item.CompletedAt.Value.Date == now.Date)
                    .SumAsync(item => (decimal?)item.Amount, cancellationToken) ?? 0;

                // Grouped checkouts are one approval item even though they hold several slots.
                var pendingApprovals = await _approvalNotifier.GetPendingCountAsync();
                var pendingRefunds = await _db.PaymentRefunds.AsNoTracking()
                    .CountAsync(item => item.Status == RefundStatus.Pending || item.Status == RefundStatus.Processing,
                        cancellationToken);

                var courtsTotal = await _db.Courts.AsNoTracking()
                    .CountAsync(item => item.IsActive
                        && item.Status != CourtStatus.Closed && item.Status != CourtStatus.Maintenance,
                        cancellationToken);
                var courtsInUse = await bookings
                    .Where(item => item.BookingDate == today && item.IsActive && BlockingStatuses.Contains(item.Status))
                    .Select(item => item.CourtId)
                    .Distinct()
                    .CountAsync(cancellationToken);
                var courtOccupancyPercent = courtsTotal == 0
                    ? 0m
                    : Math.Round((decimal)courtsInUse * 100m / courtsTotal, 1);

                var outstanding = bookings.Where(item =>
                    item.IsActive && item.BalanceAmount > 0
                    && (item.PaymentStatus == PaymentStatus.Unpaid || item.PaymentStatus == PaymentStatus.PartiallyPaid));
                var outstandingCount = await outstanding.CountAsync(cancellationToken);
                var outstandingBalance = await outstanding.SumAsync(item => (decimal?)item.BalanceAmount, cancellationToken) ?? 0;

                var activeGroupsToday = await bookings
                    .Where(item => item.BookingDate == today && item.IsActive && item.BookingGroupId != null
                        && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow)
                    .Select(item => item.BookingGroupId)
                    .Distinct()
                    .CountAsync(cancellationToken);

                var statusRows = await bookings
                    .Where(item => item.BookingDate == today && item.IsActive
                        && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow)
                    .GroupBy(item => item.Status)
                    .Select(group => new { Status = group.Key, Count = group.Count() })
                    .ToListAsync(cancellationToken);

                var statusBreakdown = statusRows
                    .Select(item => new MobileBookingStatusCount
                    {
                        Status = item.Status.GetDisplayName(),
                        Count = item.Count
                    })
                    .OrderByDescending(item => item.Count)
                    .ThenBy(item => item.Status, StringComparer.Ordinal)
                    .ToList();

                var todaySchedule = await BuildTodayScheduleAsync(today, cancellationToken);

                var response = new MobileBookingOverviewResponse
                {
                    CurrencySymbol = currencySymbol,
                    GeneratedAtUtc = now,
                    Metrics = new MobileBookingMetrics
                    {
                        TodaysBookings = todaysBookings,
                        UpcomingConfirmed = upcomingConfirmed,
                        PendingAction = pendingAction,
                        InProgress = inProgress,
                        CompletedToday = completedToday,
                        CancelledLast7Days = cancelledLast7Days,
                        TodaysRevenue = todaysRevenue,
                        PendingApprovals = pendingApprovals,
                        PendingRefunds = pendingRefunds,
                        CourtOccupancyPercent = courtOccupancyPercent,
                        CourtsInUse = courtsInUse,
                        CourtsTotal = courtsTotal,
                        OutstandingBalance = outstandingBalance,
                        OutstandingCount = outstandingCount,
                        ActiveGroupsToday = activeGroupsToday
                    },
                    StatusBreakdown = statusBreakdown,
                    TodaySchedule = todaySchedule
                };

                return Ok(MobileApiResponse<MobileBookingOverviewResponse>.Ok("Bookings overview loaded.", response));
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception,
                    "Unexpected error while loading the mobile Bookings overview for user {UserId}.", userId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<MobileBookingOverviewResponse>.Fail(
                        "Something went wrong. Please try again later."));
            }
        }

        /// <summary>
        /// Group-aware bookings listing for the mobile admin app. One endpoint serves all five
        /// views (all / pending approvals / confirmed-upcoming / completed / cancelled) via the
        /// <paramref name="view"/> parameter, with server-side search, an optional status filter
        /// (for the "all" view) and pagination. Multi-slot checkouts are collapsed into a single
        /// logical row and paginated as groups so a BookingGroup is never split across pages.
        /// Read-only: no data is mutated.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetList(
            [FromQuery] string? view,
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] int? page,
            [FromQuery] int? pageSize,
            CancellationToken cancellationToken)
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdValue, out var userId))
            {
                return ListSessionExpired();
            }

            var isActive = await _db.Users.AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => item.IsActive)
                .FirstOrDefaultAsync(cancellationToken);
            if (!isActive)
            {
                return ListSessionExpired();
            }

            try
            {
                var normalizedView = NormalizeView(view);
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var currentPage = page is > 0 ? page.Value : 1;
                var size = pageSize is >= 5 and <= 50 ? pageSize.Value : 20;

                var query = _db.Bookings.AsNoTracking()
                    .Include(item => item.Customer)
                    .Include(item => item.Court).ThenInclude(court => court.Facility)
                    .Include(item => item.Sport)
                    .Include(item => item.BookingGroup)
                    .Where(item => item.IsActive);

                query = normalizedView switch
                {
                    "pendingApprovals" => query.Where(item => item.Status == BookingStatus.PendingApproval),
                    "confirmed" => query.Where(item => item.Status == BookingStatus.Confirmed && item.BookingDate >= today),
                    "completed" => query.Where(item => item.Status == BookingStatus.Completed),
                    "cancelled" => query.Where(item => item.Status == BookingStatus.Cancelled),
                    _ => query
                };

                // The dedicated views are already status-scoped; only "all" takes a status filter.
                if (normalizedView == "all" && Enum.TryParse<BookingStatus>(status, true, out var statusFilter))
                {
                    query = query.Where(item => item.Status == statusFilter);
                }

                if (!string.IsNullOrWhiteSpace(search))
                {
                    var term = search.Trim().ToLower();
                    query = query.Where(item =>
                        item.BookingNumber.ToLower().Contains(term)
                        || item.Customer.FirstName.ToLower().Contains(term)
                        || item.Customer.LastName.ToLower().Contains(term)
                        || item.Customer.CustomerCode.ToLower().Contains(term)
                        || item.Customer.PrimaryPhone.Contains(term)
                        || item.Court.Name.ToLower().Contains(term)
                        || item.Sport.Name.ToLower().Contains(term)
                        || (item.BookingGroup != null && item.BookingGroup.GroupNumber.ToLower().Contains(term))
                        || (item.ReferenceNumber != null && item.ReferenceNumber.ToLower().Contains(term)));
                }

                var rows = await query.ToListAsync(cancellationToken);

                // Collapse each multi-slot checkout into one ordered slot list, then page over the
                // groups (not the raw slots) so grouped bookings stay a single logical record.
                var groups = rows
                    .GroupBy(item => item.BookingGroupId.HasValue ? item.BookingGroupId.Value.ToString() : "b" + item.Id)
                    .Select(group => group.OrderBy(item => item.BookingDate).ThenBy(item => item.StartTime).ToList())
                    .ToList();

                groups = normalizedView == "confirmed"
                    ? groups.OrderBy(slots => slots[0].BookingDate).ThenBy(slots => slots[0].StartTime).ToList()
                    : groups.OrderByDescending(slots => slots[0].BookingDate).ThenByDescending(slots => slots[0].StartTime).ToList();

                var totalRecords = groups.Count;
                var totalPages = Math.Max(1, (int)Math.Ceiling(totalRecords / (double)size));
                currentPage = Math.Min(currentPage, totalPages);

                var items = groups
                    .Skip((currentPage - 1) * size)
                    .Take(size)
                    .Select(BuildListItem)
                    .ToList();

                var settings = await _db.SystemSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
                var currencySymbol = string.IsNullOrWhiteSpace(settings?.CurrencySymbol)
                    ? "Rs"
                    : settings!.CurrencySymbol!;

                var response = new MobileBookingListResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Items = items
                };

                return Ok(MobileApiResponse<MobileBookingListResponse>.Ok("Bookings loaded.", response));
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception,
                    "Unexpected error while loading the mobile Bookings list for user {UserId}.", userId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<MobileBookingListResponse>.Fail(
                        "Something went wrong. Please try again later."));
            }
        }

        private async Task<List<MobileBookingScheduleItem>> BuildTodayScheduleAsync(
            DateOnly today,
            CancellationToken cancellationToken)
        {
            var rows = await _db.Bookings.AsNoTracking()
                .Include(item => item.Customer)
                .Include(item => item.Court)
                .Include(item => item.Sport)
                .Include(item => item.BookingGroup)
                .Where(item => item.BookingDate == today && item.IsActive
                    && item.Status != BookingStatus.Cancelled && item.Status != BookingStatus.NoShow)
                .ToListAsync(cancellationToken);

            // A multi-court / multi-slot checkout is one schedule row; standalone bookings stay
            // individual. Grouping in memory (rather than SQL) keeps whole groups together, the
            // same approach the MVC Approvals screen uses.
            return rows
                .GroupBy(item => item.BookingGroupId.HasValue ? item.BookingGroupId.Value.ToString() : "b" + item.Id)
                .Select(group =>
                {
                    var slots = group.OrderBy(item => item.StartTime).ToList();
                    var primary = slots[0];
                    var isGrouped = primary.BookingGroupId.HasValue;
                    var totalAmount = Math.Round(slots.Sum(item => item.TotalAmount), 2);
                    var paidAmount = Math.Round(slots.Sum(item => item.PaidAmount), 2);
                    var paymentStatus = slots.All(item => item.PaymentStatus == PaymentStatus.Paid)
                        ? PaymentStatus.Paid
                        : primary.PaymentStatus;

                    return new MobileBookingScheduleItem
                    {
                        Id = primary.Id,
                        BookingNumber = primary.BookingNumber,
                        GroupNumber = isGrouped ? primary.BookingGroup?.GroupNumber : null,
                        IsGrouped = isGrouped,
                        SlotCount = slots.Count,
                        StartTime = slots.Min(item => item.StartTime).ToString("HH:mm"),
                        EndTime = slots.Max(item => item.EndTime).ToString("HH:mm"),
                        CustomerName = ($"{primary.Customer.FirstName} {primary.Customer.LastName}").Trim(),
                        CourtName = string.Join(", ", slots.Select(item => item.Court.Name).Distinct()),
                        SportName = primary.Sport.Name,
                        Status = (isGrouped && primary.BookingGroup is not null
                            ? primary.BookingGroup.Status
                            : primary.Status).GetDisplayName(),
                        PaymentStatus = paymentStatus.GetDisplayName(),
                        TotalAmount = totalAmount,
                        PaidAmount = paidAmount,
                        BalanceAmount = Math.Round(totalAmount - paidAmount, 2)
                    };
                })
                .OrderBy(item => item.StartTime, StringComparer.Ordinal)
                .Take(12)
                .ToList();
        }

        private static string NormalizeView(string? view) => view?.Trim().ToLowerInvariant() switch
        {
            "pendingapprovals" or "pending" or "approvals" => "pendingApprovals",
            "confirmed" or "upcoming" => "confirmed",
            "completed" => "completed",
            "cancelled" or "canceled" => "cancelled",
            _ => "all"
        };

        // Aggregates the (already date/time-ordered) slots of one booking or one BookingGroup into a
        // single list row: combined courts/sports, summed money, and a group-aware payment state.
        private static MobileBookingListItem BuildListItem(List<Booking> slots)
        {
            var primary = slots[0];
            var isGrouped = primary.BookingGroupId.HasValue && slots.Count > 1;
            var totalAmount = Math.Round(slots.Sum(item => item.TotalAmount), 2);
            var paidAmount = Math.Round(slots.Sum(item => item.PaidAmount), 2);
            var paymentStatus = slots.All(item => item.PaymentStatus == PaymentStatus.Paid)
                ? PaymentStatus.Paid
                : primary.PaymentStatus;

            return new MobileBookingListItem
            {
                Id = primary.Id,
                Number = isGrouped
                    ? primary.BookingGroup?.GroupNumber ?? primary.BookingNumber
                    : primary.BookingNumber,
                GroupNumber = isGrouped ? primary.BookingGroup?.GroupNumber : null,
                IsGrouped = isGrouped,
                SlotCount = slots.Count,
                CustomerName = ($"{primary.Customer.FirstName} {primary.Customer.LastName}").Trim(),
                CustomerPhone = primary.Customer.PrimaryPhone ?? string.Empty,
                BookingDate = slots.Min(item => item.BookingDate).ToDateTime(TimeOnly.MinValue),
                StartTime = slots.Min(item => item.StartTime).ToString("HH:mm"),
                EndTime = slots.Max(item => item.EndTime).ToString("HH:mm"),
                CourtName = string.Join(", ", slots.Select(item => item.Court.Name).Distinct()),
                FacilityName = primary.Court.Facility?.Name ?? string.Empty,
                SportName = string.Join(", ", slots.Select(item => item.Sport.Name).Distinct()),
                Status = primary.Status.GetDisplayName(),
                PaymentStatus = paymentStatus.GetDisplayName(),
                Source = primary.Source.GetDisplayName(),
                TotalAmount = totalAmount,
                PaidAmount = paidAmount,
                BalanceAmount = Math.Round(totalAmount - paidAmount, 2),
                IsWalkIn = primary.IsWalkIn,
                IsMemberBooking = primary.IsMemberBooking,
                CreatedAt = primary.CreatedAt
            };
        }

        private IActionResult ListSessionExpired() =>
            Unauthorized(MobileApiResponse<MobileBookingListResponse>.Fail(
                "Your session is no longer valid. Please sign in again."));

        private IActionResult SessionExpired() =>
            Unauthorized(MobileApiResponse<MobileBookingOverviewResponse>.Fail(
                "Your session is no longer valid. Please sign in again."));
    }
}
