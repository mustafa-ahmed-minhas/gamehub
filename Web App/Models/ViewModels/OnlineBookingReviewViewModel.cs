using System.ComponentModel.DataAnnotations;
using GameHub.Helpers;

namespace GameHub.Models.ViewModels
{
    public class OnlineBookingReviewViewModel
    {
        [Required]
        public int CourtId { get; set; }

        public DateOnly BookingDate { get; set; }

        public string StartTime { get; set; } = string.Empty;

        public int DurationMinutes { get; set; }

        /// <summary>
        /// Slots selected in the booking cart (max 5, optionally across dates). When empty
        /// the single BookingDate/StartTime/DurationMinutes fields above are used, which
        /// keeps older single-slot clients working.
        /// </summary>
        public List<OnlineBookingSlotInput> Slots { get; set; } = new();

        [Range(1, 500)]
        public int PlayerCount { get; set; } = 1;

        [MaxLength(500)]
        public string? CustomerNotes { get; set; }

        [MaxLength(500)]
        public string? SpecialRequest { get; set; }

        [MustBeTrue(ErrorMessage = "Please accept the booking policy.")]
        public bool AcceptBookingPolicy { get; set; }

        [MustBeTrue(ErrorMessage = "Please accept the cancellation policy.")]
        public bool AcceptCancellationPolicy { get; set; }
    }
}
