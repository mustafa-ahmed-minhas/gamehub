namespace GameHub.Models.ViewModels
{
    /// <summary>
    /// One slot picked on the public booking page. A single review can carry up to
    /// five of these, optionally across different dates.
    /// </summary>
    public class OnlineBookingSlotInput
    {
        public DateOnly BookingDate { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public int DurationMinutes { get; set; }
    }
}
