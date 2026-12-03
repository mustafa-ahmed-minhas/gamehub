using System.ComponentModel.DataAnnotations;
using GameHub.Models.Enums;

namespace GameHub.Models.Entities
{
    public class PaymentSplit
    {
        public int Id { get; set; }
        public int PaymentId { get; set; }
        public InvoicePaymentMethod Method { get; set; }
        public decimal Amount { get; set; }
        [MaxLength(120)] public string? ReferenceNumber { get; set; }
        public int DisplayOrder { get; set; }
        public DateTime CreatedAt { get; set; }

        public Payment Payment { get; set; } = null!;
    }
}
