namespace GameHub.Models.Api
{
    /// <summary>
    /// Payload for the mobile dashboard. Figures mirror the MVC admin dashboard so
    /// the app and the web ERP always show the same numbers.
    /// </summary>
    public sealed class MobileDashboardResponse
    {
        public string Range { get; init; } = "today";

        public string CurrencySymbol { get; init; } = "Rs";

        public DateTime GeneratedAtUtc { get; init; }

        public MobileDashboardMetrics Metrics { get; init; } = new();

        public IReadOnlyList<MobileDashboardActivity> RecentActivity { get; init; } = Array.Empty<MobileDashboardActivity>();

        public IReadOnlyList<MobileDashboardScheduleItem> TodaySchedule { get; init; } = Array.Empty<MobileDashboardScheduleItem>();
    }

    public sealed class MobileDashboardMetrics
    {
        public int Bookings { get; init; }

        public int BookingsPrevious { get; init; }

        public int? BookingsChangePercent { get; init; }

        public decimal Revenue { get; init; }

        public decimal RevenuePrevious { get; init; }

        public int? RevenueChangePercent { get; init; }

        public decimal OccupancyPercent { get; init; }

        public int CourtsInUse { get; init; }

        public int CourtsTotal { get; init; }

        public int PeriodDays { get; init; } = 1;

        public int PendingPaymentsCount { get; init; }

        public decimal PendingPaymentsAmount { get; init; }
    }

    public sealed class MobileDashboardActivity
    {
        /// <summary>booking, payment, customer or request; the app maps this to an icon.</summary>
        public string Kind { get; init; } = "booking";

        public string Title { get; init; } = string.Empty;

        public string Detail { get; init; } = string.Empty;

        public DateTime OccurredAtUtc { get; init; }

        /// <summary>success, warning, neutral or danger.</summary>
        public string Tone { get; init; } = "neutral";
    }

    public sealed class MobileDashboardScheduleItem
    {
        public string StartTime { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string CourtName { get; init; } = string.Empty;

        public string SportName { get; init; } = string.Empty;

        /// <summary>Display name such as "Confirmed" or "Pending Approval".</summary>
        public string Status { get; init; } = string.Empty;
    }
}
