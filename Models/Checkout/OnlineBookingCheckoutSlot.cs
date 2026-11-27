namespace GameHub.Models.Checkout
{
    /// <summary>
    /// A priced slot inside a checkout session. One session can hold up to five
    /// slots; the amounts are always recalculated on the server.
    /// </summary>
    public class OnlineBookingCheckoutSlot
    {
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
