using System.Security.Claims;
using GameHub.Data;
using GameHub.Filters;
using GameHub.Models.Checkout;
using GameHub.Models.Entities;
using GameHub.Models.Enums;
using GameHub.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers
{
    [CustomerAuthorize]
    public class MyInvoicesController : Controller
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly IInvoiceService _invoiceService;

        public MyInvoicesController(ApplicationDbContext dbContext, IInvoiceService invoiceService)
        {
            _dbContext = dbContext;
            _invoiceService = invoiceService;
        }

        [HttpGet]
        public async Task<IActionResult> Index(string tab = "all")
        {
            var customerId = CurrentCustomerId();
            var settings = await _dbContext.SystemSettings.AsNoTracking().FirstOrDefaultAsync() ?? new SystemSettings();

            // Multiple slots paid in one checkout each keep their own invoice row so receipts
            // and payment records stay per booking, but the customer must see a single
            // consolidated invoice for the whole booking group.
            var bookingInvoices = await BuildConsolidatedBookingInvoicesAsync(customerId);

            var membershipInvoices = await _dbContext.MembershipInvoices
                .AsNoTracking()
                .Include(x => x.CustomerMembership)
                    .ThenInclude(x => x.MembershipPlan)
                .Where(x => x.CustomerId == customerId)
                .OrderByDescending(x => x.InvoiceDate)
                .ToListAsync();

            var normalizedTab = new[] { "bookings", "memberships" }.Contains(tab?.ToLowerInvariant() ?? string.Empty)
                ? tab!.ToLowerInvariant()
                : "all";

            ViewBag.Tab = normalizedTab;
            ViewBag.CurrencySymbol = settings.CurrencySymbol ?? "Rs";
            ViewBag.BookingInvoices = normalizedTab is "all" or "bookings" ? bookingInvoices : new List<BookingInvoice>();
            ViewBag.MembershipInvoices = normalizedTab is "all" or "memberships" ? membershipInvoices : new List<MembershipInvoice>();
            ViewBag.BookingCount = bookingInvoices.Count;
            ViewBag.MembershipCount = membershipInvoices.Count;
            ViewBag.Outstanding = bookingInvoices.Where(x => x.BalanceAmount > 0).Sum(x => x.BalanceAmount);

            return View();
        }

        [HttpGet]
        public async Task<IActionResult> Details(int id, string? type)
        {
            var customerId = CurrentCustomerId();
            var normalized = (type ?? string.Empty).Trim().ToLowerInvariant();

            // Booking and membership invoices live in separate tables with independent identity
            // sequences, so a bare id is ambiguous. Resolve strictly by type, and only fall back to
            // the legacy id-only lookup when no type was supplied.
            if (normalized == "membership")
            {
                return await ShowMembershipInvoiceAsync(id, customerId);
            }

            if (normalized == "booking")
            {
                return await ShowBookingInvoiceAsync(id, customerId);
            }

            var bookingInvoice = await _dbContext.BookingInvoices
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id && x.CustomerId == customerId);

            if (bookingInvoice != null) return await ShowBookingInvoiceAsync(bookingInvoice.Id, customerId);

            return await ShowMembershipInvoiceAsync(id, customerId);
        }

        private async Task<IActionResult> ShowBookingInvoiceAsync(int id, int customerId)
        {
            var bookingInvoice = await _dbContext.BookingInvoices
                .AsNoTracking()
                .Include(x => x.Customer)
                .Include(x => x.Booking)
                .FirstOrDefaultAsync(x => x.Id == id && x.CustomerId == customerId);

            if (bookingInvoice == null) return RedirectToAction("NotFound", "Error");

            ViewBag.IsMembership = false;
            ViewBag.BookingId = bookingInvoice.BookingId;

            if (bookingInvoice.Booking?.BookingGroupId is int groupId)
            {
                var group = await _dbContext.BookingGroups.AsNoTracking()
                    .FirstOrDefaultAsync(x => x.Id == groupId && x.CustomerId == customerId);
                if (group != null)
                {
                    var slots = await _dbContext.Bookings.AsNoTracking()
                        .Include(x => x.Court)
                        .Include(x => x.Sport)
                        .Where(x => x.BookingGroupId == groupId)
                        .OrderBy(x => x.BookingDate)
                        .ThenBy(x => x.StartTime)
                        .ToListAsync();

                    if (slots.Count > 1)
                    {
                        var slotIds = slots.Select(x => x.Id).ToList();
                        var groupInvoices = await _dbContext.BookingInvoices.AsNoTracking()
                            .Where(x => x.CustomerId == customerId && slotIds.Contains(x.BookingId))
                            .ToListAsync();

                        var consolidated = BuildConsolidatedInvoice(group, slots, groupInvoices);
                        consolidated.Customer = bookingInvoice.Customer;

                        ViewBag.IsGrouped = true;
                        ViewBag.BookingGroup = group;
                        ViewBag.GroupSlots = slots;
                        ViewBag.GroupInvoices = groupInvoices;
                        return View("Details", consolidated);
                    }
                }
            }

            return View("Details", bookingInvoice);
        }

        private async Task<IActionResult> ShowMembershipInvoiceAsync(int id, int customerId)
        {
            var membershipInvoice = await _dbContext.MembershipInvoices
                .AsNoTracking()
                .Include(x => x.Customer)
                .Include(x => x.CustomerMembership)
                    .ThenInclude(x => x.MembershipPlan)
                .FirstOrDefaultAsync(x => x.Id == id && x.CustomerId == customerId);

            if (membershipInvoice == null) return RedirectToAction("NotFound", "Error");

            ViewBag.IsMembership = true;
            return View("Details", membershipInvoice);
        }

        [HttpGet]
        public async Task<IActionResult> Booking(int bookingId)
        {
            var customerId = CurrentCustomerId();
            var booking = await _dbContext.Bookings.AsNoTracking()
                .Where(x => x.Id == bookingId && x.CustomerId == customerId)
                .Select(x => new { x.Id, x.BookingGroupId })
                .FirstOrDefaultAsync();
            if (booking == null) return RedirectToAction("NotFound", "Error");

            // Reuse an existing invoice from the same booking group before creating one, so
            // opening a sibling slot never adds a duplicate per-slot invoice to the group.
            var invoiceId = await FindExistingBookingInvoiceIdAsync(customerId, booking.Id, booking.BookingGroupId);
            if (invoiceId == null)
            {
                invoiceId = (await _invoiceService.EnsureBookingInvoiceAsync(bookingId)).Id;
            }

            return RedirectToAction("Details", new { id = invoiceId.Value, type = "booking" });
        }

        [HttpGet]
        public async Task<IActionResult> Membership(int membershipId)
        {
            var customerId = CurrentCustomerId();
            var membership = await _dbContext.CustomerMemberships
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == membershipId && x.CustomerId == customerId);
            if (membership == null) return RedirectToAction("NotFound", "Error");

            var invoice = await _dbContext.MembershipInvoices.AsNoTracking().FirstOrDefaultAsync(x => x.CustomerMembershipId == membershipId);

            if (invoice == null)
            {
                // Backstop only: a membership created before this screen existed has no invoice yet.
                // Such a record is always the original purchase, because renewals and upgrades each
                // create their own term record with its own invoice.
                invoice = await _invoiceService.EnsureMembershipInvoiceAsync(
                    membershipId,
                    MembershipOperation.Join,
                    membership.JoiningFee);
            }

            return RedirectToAction("Details", new { id = invoice.Id, type = "membership" });
        }

        /// <summary>
        /// A booking group keeps one invoice per slot for payment/receipt traceability, but the
        /// customer should see one invoice per group. Collapse grouped rows into a single
        /// projection; single bookings are returned untouched.
        /// </summary>
        private async Task<List<BookingInvoice>> BuildConsolidatedBookingInvoicesAsync(int customerId)
        {
            var invoiceRows = await _dbContext.BookingInvoices.AsNoTracking()
                .Include(x => x.Booking)
                .Where(x => x.CustomerId == customerId)
                .OrderByDescending(x => x.InvoiceDate)
                .ToListAsync();

            var groupIds = invoiceRows
                .Where(x => x.Booking?.BookingGroupId.HasValue == true)
                .Select(x => x.Booking!.BookingGroupId!.Value)
                .Distinct()
                .ToList();

            var groups = new Dictionary<int, BookingGroup>();
            var slotsByGroup = new Dictionary<int, List<Booking>>();

            if (groupIds.Count > 0)
            {
                groups = await _dbContext.BookingGroups.AsNoTracking()
                    .Where(x => x.CustomerId == customerId && groupIds.Contains(x.Id))
                    .ToDictionaryAsync(x => x.Id);

                var slots = await _dbContext.Bookings.AsNoTracking()
                    .Include(x => x.Court)
                    .Include(x => x.Sport)
                    .Where(x => x.BookingGroupId.HasValue && groupIds.Contains(x.BookingGroupId.Value))
                    .OrderBy(x => x.BookingDate)
                    .ThenBy(x => x.StartTime)
                    .ToListAsync();

                slotsByGroup = slots
                    .GroupBy(x => x.BookingGroupId!.Value)
                    .ToDictionary(x => x.Key, x => x.ToList());
            }

            var result = new List<BookingInvoice>();
            var handledGroups = new HashSet<int>();

            foreach (var invoice in invoiceRows)
            {
                if (invoice.Booking?.BookingGroupId is not int groupId)
                {
                    result.Add(invoice);
                    continue;
                }

                if (!handledGroups.Add(groupId)) continue;

                var groupInvoices = invoiceRows
                    .Where(x => x.Booking?.BookingGroupId == groupId)
                    .ToList();
                var slots = slotsByGroup.TryGetValue(groupId, out var found)
                    ? found
                    : new List<Booking>();

                if (groupInvoices.Count == 1 && slots.Count < 2)
                {
                    result.Add(groupInvoices[0]);
                    continue;
                }

                groups.TryGetValue(groupId, out var group);
                result.Add(BuildConsolidatedInvoice(group, slots, groupInvoices));
            }

            return result
                .OrderByDescending(x => x.InvoiceDate)
                .ThenByDescending(x => x.Id)
                .ToList();
        }

        private static BookingInvoice BuildConsolidatedInvoice(
            BookingGroup? group,
            IReadOnlyList<Booking> slots,
            IReadOnlyList<BookingInvoice> invoices)
        {
            // The earliest invoice is the stable identity for the group's single customer-facing
            // invoice, so every slot and every entry point resolves to the same document.
            var canonical = invoices.OrderBy(x => x.InvoiceDate).ThenBy(x => x.Id).First();
            var invoiceByBooking = invoices
                .GroupBy(x => x.BookingId)
                .ToDictionary(x => x.Key, x => x.First());

            BookingInvoice? ForSlot(Booking slot) =>
                invoiceByBooking.TryGetValue(slot.Id, out var invoice) ? invoice : null;

            decimal subtotal, discount, tax, total, paid, balance;
            if (slots.Count > 0)
            {
                subtotal = slots.Sum(x => ForSlot(x)?.Subtotal ?? x.BaseAmount);
                discount = slots.Sum(x => ForSlot(x)?.DiscountAmount ?? (x.MembershipDiscountAmount + x.ManualDiscountAmount));
                tax = slots.Sum(x => ForSlot(x)?.TaxAmount ?? x.TaxAmount);
                total = slots.Sum(x => ForSlot(x)?.TotalAmount ?? x.TotalAmount);
                paid = slots.Sum(x => ForSlot(x)?.PaidAmount ?? x.PaidAmount);
                balance = slots.Sum(x => ForSlot(x)?.BalanceAmount ?? x.BalanceAmount);
            }
            else
            {
                subtotal = invoices.Sum(x => x.Subtotal);
                discount = invoices.Sum(x => x.DiscountAmount);
                tax = invoices.Sum(x => x.TaxAmount);
                total = invoices.Sum(x => x.TotalAmount);
                paid = invoices.Sum(x => x.PaidAmount);
                balance = invoices.Sum(x => x.BalanceAmount);
            }

            var courtNames = (slots.Count > 0
                    ? slots.Select(x => x.Court?.Name)
                    : invoices.Select(x => x.CourtName))
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => x!)
                .Distinct()
                .ToList();
            var sportNames = (slots.Count > 0
                    ? slots.Select(x => x.Sport?.Name)
                    : invoices.Select(x => x.SportName))
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => x!)
                .Distinct()
                .ToList();

            var firstDate = slots.Count > 0 ? slots.Min(x => x.BookingDate) : canonical.BookingDate;
            var firstStart = slots.Count > 0 ? slots.Min(x => x.StartTime) : canonical.StartTime;
            var lastEnd = slots.Count > 0 ? slots.Max(x => x.EndTime) : canonical.EndTime;
            var bookingNumbers = slots.Count > 0
                ? string.Join(", ", slots.Select(x => x.BookingNumber))
                : canonical.BookingNumber;
            var isPaid = slots.Count > 0
                ? slots.All(x => ForSlot(x)?.IsPaid ?? (x.BalanceAmount <= 0 && x.PaidAmount > 0))
                : invoices.All(x => x.IsPaid);

            return new BookingInvoice
            {
                Id = canonical.Id,
                InvoiceNumber = canonical.InvoiceNumber,
                BookingId = canonical.BookingId,
                CustomerId = canonical.CustomerId,
                InvoiceDate = canonical.InvoiceDate,
                Subtotal = Math.Round(subtotal, 2),
                DiscountAmount = Math.Round(discount, 2),
                TaxAmount = Math.Round(tax, 2),
                TotalAmount = Math.Round(total, 2),
                PaidAmount = Math.Round(paid, 2),
                BalanceAmount = Math.Round(balance, 2),
                Currency = canonical.Currency,
                CurrencySymbol = canonical.CurrencySymbol,
                ArenaName = canonical.ArenaName,
                ArenaPhone = canonical.ArenaPhone,
                ArenaEmail = canonical.ArenaEmail,
                ArenaAddress = canonical.ArenaAddress,
                CustomerName = canonical.CustomerName,
                CustomerEmail = canonical.CustomerEmail,
                CustomerPhone = canonical.CustomerPhone,
                BookingNumber = group?.GroupNumber ?? bookingNumbers,
                CourtName = courtNames.Count > 0 ? string.Join(", ", courtNames) : canonical.CourtName,
                SportName = sportNames.Count > 0 ? string.Join(", ", sportNames) : canonical.SportName,
                BookingDate = firstDate,
                StartTime = firstStart,
                EndTime = lastEnd,
                IsPaid = isPaid,
                CreatedAt = canonical.CreatedAt,
                Booking = canonical.Booking,
                Customer = canonical.Customer
            };
        }

        private async Task<int?> FindExistingBookingInvoiceIdAsync(int customerId, int bookingId, int? bookingGroupId)
        {
            var query = _dbContext.BookingInvoices.AsNoTracking()
                .Where(x => x.CustomerId == customerId);

            if (bookingGroupId is int groupId)
            {
                query = query.Where(x => _dbContext.Bookings
                    .Any(booking => booking.Id == x.BookingId && booking.BookingGroupId == groupId));
            }
            else
            {
                query = query.Where(x => x.BookingId == bookingId);
            }

            return await query
                .OrderBy(x => x.InvoiceDate)
                .ThenBy(x => x.Id)
                .Select(x => (int?)x.Id)
                .FirstOrDefaultAsync();
        }

        private int CurrentCustomerId() => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
    }
}
