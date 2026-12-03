namespace GameHub.Models.Checkout
{
    /// <summary>
    /// A priced slot inside a checkout session. One session can hold up to five
    /// slots across one or more courts; the amounts are always recalculated on the
    /// server. The court fields pin every slot to the court it was priced on.
    /// </summary>
    public class OnlineBookingCheckoutSlot
    {
        public int CourtId { get; set; }
        public int SportId { get; set; }
        public int FacilityId { get; set; }
        public string CourtName { get; set; } = string.Empty;
        public string SportName { get; set; } = string.Empty;
        public string FacilityName { get; set; } = string.Empty;
        public DateOnly BookingDate { get; set; }
        public TimeOnly StartTime { get; set; }
        public TimeOnly EndTime { get; set; }
        public int DurationMinutes { get; set; }
        public int? CustomerMembershipId { get; set; }
        public decimal BaseAmount { get; set; }
        public decimal MembershipDiscountAmount { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public bool IsPeakRate { get; set; }
    }
}
