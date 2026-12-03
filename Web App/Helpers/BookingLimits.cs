namespace GameHub.Helpers
{
    /// <summary>
    /// Booking rules shared by every entry point (website checkout, admin manual
    /// booking). Enforced on the client for feedback and on the server for integrity.
    /// </summary>
    public static class BookingLimits
    {
        /// <summary>Maximum slots one booking request may create, across all dates.</summary>
        public const int MaxSlotsPerBooking = 5;
    }
}
