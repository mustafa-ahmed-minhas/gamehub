namespace GameHub.Models.Api
{
    /// <summary>
    /// Read-only Booking overview payload for the mobile admin app. Figures mirror the
    /// MVC Bookings index and admin dashboard; grouped (multi-court / multi-slot) checkouts
    /// are counted and displayed as one commercial unit so BookingGroup relationships hold.
    /// </summary>
    public sealed class MobileBookingOverviewResponse
    {
        public string CurrencySymbol { get; set; } = "Rs";
        public DateTime GeneratedAtUtc { get; set; }
        public MobileBookingMetrics Metrics { get; set; } = new();
        public List<MobileBookingStatusCount> StatusBreakdown { get; set; } = new();
        public List<MobileBookingScheduleItem> TodaySchedule { get; set; } = new();
    }

    public sealed class MobileBookingMetrics
    {
        public int TodaysBookings { get; set; }
        public int UpcomingConfirmed { get; set; }
        public int PendingAction { get; set; }
        public int InProgress { get; set; }
        public int CompletedToday { get; set; }
        public int CancelledLast7Days { get; set; }
        public decimal TodaysRevenue { get; set; }
        public int PendingApprovals { get; set; }
        public int PendingRefunds { get; set; }
        public decimal CourtOccupancyPercent { get; set; }
        public int CourtsInUse { get; set; }
        public int CourtsTotal { get; set; }
        public decimal OutstandingBalance { get; set; }
        public int OutstandingCount { get; set; }
        public int ActiveGroupsToday { get; set; }
    }

    public sealed class MobileBookingStatusCount
    {
        public string Status { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public sealed class MobileBookingScheduleItem
    {
        public int Id { get; set; }
        public string BookingNumber { get; set; } = string.Empty;
        public string? GroupNumber { get; set; }
        public bool IsGrouped { get; set; }
        public int SlotCount { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public string CourtName { get; set; } = string.Empty;
        public string SportName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string PaymentStatus { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal BalanceAmount { get; set; }
    }

    /// <summary>
    /// One logical booking row for the mobile listings. A multi-slot checkout (shared
    /// <c>BookingGroupId</c>) is collapsed into a single record with combined courts, slot count
    /// and money, mirroring the ERP approvals grouping so a group is never split across rows.
    /// </summary>
    public sealed class MobileBookingListItem
    {
        public int Id { get; set; }
        public string Number { get; set; } = string.Empty;
        public string? GroupNumber { get; set; }
        public bool IsGrouped { get; set; }
        public int SlotCount { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string CustomerPhone { get; set; } = string.Empty;
        public DateTime BookingDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string CourtName { get; set; } = string.Empty;
        public string FacilityName { get; set; } = string.Empty;
        public string SportName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string PaymentStatus { get; set; } = string.Empty;
        public string Source { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal BalanceAmount { get; set; }
        public bool IsWalkIn { get; set; }
        public bool IsMemberBooking { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public sealed class MobileBookingListResponse
    {
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalRecords { get; set; }
        public int TotalPages { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public List<MobileBookingListItem> Items { get; set; } = new();
    }
}
