namespace GameHub.Models.ViewModels
{
    /// <summary>
    /// One slot picked on the public booking page. A single review can carry up to
    /// five of these, optionally across different dates and courts. When CourtId is
    /// empty the posted CourtId on the review is used, which keeps older clients working.
    /// </summary>
    public class OnlineBookingSlotInput
    {
        public int? CourtId { get; set; }
        public DateOnly BookingDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public int DurationMinutes { get; set; }
    }
}
