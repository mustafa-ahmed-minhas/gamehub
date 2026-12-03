using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GameHub.Migrations
{
    /// <inheritdoc />
    public partial class AllowMultiBookingPaymentReceipts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PaymentReceipts_PaymentTransactionId",
                table: "PaymentReceipts");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentReceipts_PaymentTransactionId_BookingId",
                table: "PaymentReceipts",
                columns: new[] { "PaymentTransactionId", "BookingId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_PaymentReceipts_PaymentTransactionId_BookingId",
                table: "PaymentReceipts");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentReceipts_PaymentTransactionId",
                table: "PaymentReceipts",
                column: "PaymentTransactionId",
                unique: true);
        }
    }
}
