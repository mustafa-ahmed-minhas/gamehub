using GameHub.Models.Enums;
using System.ComponentModel.DataAnnotations;

namespace GameHub.Models.Entities
{
    /// <summary>
    /// Groups the individual slot bookings created by a single multi-slot checkout so they can be
    /// approved, rejected, and invoiced as one commercial unit while each slot stays schedulable.
    /// </summary>
    public class BookingGroup
    {
        public int Id { get; set; }

        [Required, MaxLength(30)]
        public string GroupNumber { get; set; } = string.Empty;

        public int CustomerId { get; set; }
        public int PaymentTransactionId { get; set; }

        public BookingStatus Status { get; set; } = BookingStatus.PendingApproval;

        public decimal Subtotal { get; set; }
        public decimal DiscountTotal { get; set; }
        public decimal TaxTotal { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal PaidAmount { get; set; }

        public int? SalesOrderId { get; set; }
        public int? ApprovedByUserId { get; set; }

        [MaxLength(80)]
        public string? CheckoutToken { get; set; }

        [MaxLength(1000)]
        public string? Notes { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime? ConfirmedAt { get; set; }
        public DateTime? CancelledAt { get; set; }
        public bool IsActive { get; set; } = true;

        public Customer Customer { get; set; } = null!;
        public PaymentTransaction PaymentTransaction { get; set; } = null!;
        public SalesOrder? SalesOrder { get; set; }
        public ICollection<Booking> Bookings { get; set; } = new List<Booking>();
    }
}