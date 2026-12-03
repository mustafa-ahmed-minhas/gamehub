using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Customer endpoints: a searchable, paginated directory and a profile view with
    /// booking, lead and opportunity metrics for the mobile CRM tab.
    /// </summary>
    public sealed partial class MobileCrmController
    {
        /// <summary>Customer directory filtered by name, code, phone, email or tags.</summary>
        [HttpGet("customers")]
        public async Task<IActionResult> GetCustomers(
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmCustomerPageResponse>();
            }

            return await RunAsync(userId.Value, "customers", async () =>
            {
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);

                var query = _db.Customers.AsNoTracking().AsQueryable();
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.CustomerCode.ToLower().Contains(lowered)
                        || item.FirstName.ToLower().Contains(lowered)
                        || item.LastName.ToLower().Contains(lowered)
                        || (item.FirstName + " " + item.LastName).ToLower().Contains(lowered)
                        || (item.PreferredName != null && item.PreferredName.ToLower().Contains(lowered))
                        || item.PrimaryPhone.ToLower().Contains(lowered)
                        || (item.SecondaryPhone != null && item.SecondaryPhone.ToLower().Contains(lowered))
                        || (item.WhatsAppNumber != null && item.WhatsAppNumber.ToLower().Contains(lowered))
                        || (item.Email != null && item.Email.ToLower().Contains(lowered))
                        || (item.OrganizationName != null && item.OrganizationName.ToLower().Contains(lowered))
                        || (item.City != null && item.City.ToLower().Contains(lowered))
                        || (item.CustomerTags != null && item.CustomerTags.ToLower().Contains(lowered)));
                }

                var totalRecords = await query.CountAsync(cancellationToken);
                var totalPages = Math.Max(1, (int)Math.Ceiling(totalRecords / (double)size));
                currentPage = Math.Min(currentPage, totalPages);

                var rows = await query
                    .OrderByDescending(item => item.CreatedAt)
                    .Skip((currentPage - 1) * size)
                    .Take(size)
                    .Select(item => new
                    {
                        item.Id,
                        item.CustomerCode,
                        item.FirstName,
                        item.LastName,
                        item.PrimaryPhone,
                        item.Email,
                        item.City,
                        item.CustomerType,
                        item.IsMember,
                        item.MembershipExpiryDate,
                        item.OutstandingBalance,
                        item.LoyaltyPoints,
                        item.IsBlacklisted,
                        item.IsActive,
                        item.CreatedAt,
                        item.LastVisitAt
                    })
                    .ToListAsync(cancellationToken);

                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);
                var response = new MobileCrmCustomerPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Items = rows.Select(item =>
                    {
                        var status = !item.IsMember
                            ? "Non-Member"
                            : item.MembershipExpiryDate.HasValue
                                && item.MembershipExpiryDate.Value < DateOnly.FromDateTime(DateTime.UtcNow)
                                ? "Expired"
                                : "Active Member";
                        return new MobileCrmCustomerListItem
                        {
                            Id = item.Id,
                            CustomerCode = item.CustomerCode,
                            FullName = $"{item.FirstName} {item.LastName}".Trim(),
                            Initials = Initials(item.FirstName, item.LastName),
                            PrimaryPhone = item.PrimaryPhone,
                            Email = item.Email,
                            City = item.City,
                            CustomerType = item.CustomerType.GetDisplayName(),
                            IsMember = item.IsMember,
                            MembershipStatus = status,
                            OutstandingBalance = item.OutstandingBalance,
                            LoyaltyPoints = item.LoyaltyPoints,
                            IsBlacklisted = item.IsBlacklisted,
                            IsActive = item.IsActive,
                            CreatedAtUtc = item.CreatedAt,
                            LastVisitAtUtc = item.LastVisitAt
                        };
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmCustomerPageResponse>.Ok(
                    "Customers loaded.", response));
            });
        }

        /// <summary>Single customer with lifetime metrics and recent bookings, leads and opportunities.</summary>
        [HttpGet("customers/{id:int}")]
        public async Task<IActionResult> GetCustomer(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmCustomerDetailResponse>();
            }

            return await RunAsync(userId.Value, "customer detail", async () =>
            {
                var customer = await _db.Customers.AsNoTracking()
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

                if (customer is null)
                {
                    return NotFound(MobileApiResponse<MobileCrmCustomerDetailResponse>.Fail(
                        "Customer not found."));
                }

                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var activeBookings = _db.Bookings.AsNoTracking()
                    .Where(item => item.CustomerId == id && item.IsActive);
                var totalBookings = await activeBookings.CountAsync(cancellationToken);
                var completedBookings = await activeBookings
                    .CountAsync(item => item.Status == BookingStatus.Completed, cancellationToken);
                var cancelledBookings = await activeBookings
                    .CountAsync(item => item.Status == BookingStatus.Cancelled, cancellationToken);
                var openLeads = await _db.Leads.AsNoTracking()
                    .CountAsync(item => item.CustomerId == id && item.IsActive
                        && item.Status != LeadStatus.Converted
                        && item.Status != LeadStatus.Disqualified
                        && item.Status != LeadStatus.Lost, cancellationToken);
                var activeOpportunities = _db.Opportunities.AsNoTracking()
                    .Where(item => item.CustomerId == id && item.IsActive);
                var opportunityCount = await activeOpportunities.CountAsync(cancellationToken);
                var pipelineValue = await activeOpportunities
                    .SumAsync(item => (decimal?)item.ExpectedValue, cancellationToken) ?? 0;
                var totalSpent = await _db.PaymentTransactions.AsNoTracking()
                    .Where(item => item.CustomerId == id
                        && item.Status == PaymentTransactionStatus.Succeeded)
                    .SumAsync(item => (decimal?)item.Amount, cancellationToken) ?? 0;

                var bookingRows = await activeBookings
                    .OrderByDescending(item => item.BookingDate)
                    .ThenByDescending(item => item.StartTime)
                    .Take(5)
                    .Select(item => new
                    {
                        item.BookingNumber,
                        item.BookingDate,
                        item.StartTime,
                        item.EndTime,
                        CourtName = item.Court.Name,
                        SportName = item.Sport.Name,
                        item.Status,
                        item.TotalAmount,
                        item.BalanceAmount
                    })
                    .ToListAsync(cancellationToken);

                var opportunityRows = await activeOpportunities
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.OpportunityNumber,
                        item.Name,
                        item.Stage,
                        item.ExpectedValue,
                        item.ExpectedCloseDate
                    })
                    .ToListAsync(cancellationToken);

                var leadRows = await _db.Leads.AsNoTracking()
                    .Where(item => item.CustomerId == id && item.IsActive)
                    .OrderByDescending(item => item.CreatedAt)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.LeadNumber,
                        item.CustomerName,
                        item.Status,
                        item.Source,
                        item.CreatedAt
                    })
                    .ToListAsync(cancellationToken);

                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);
                var response = new MobileCrmCustomerDetailResponse
                {
                    Id = customer.Id,
                    CustomerCode = customer.CustomerCode,
                    FullName = CustomerName(customer),
                    Initials = customer.Initials,
                    PreferredName = customer.PreferredName,
                    ProfileImageUrl = customer.ProfileImageUrl,
                    PrimaryPhone = customer.PrimaryPhone,
                    SecondaryPhone = customer.SecondaryPhone,
                    WhatsAppNumber = customer.WhatsAppNumber,
                    Email = customer.Email,
                    Gender = customer.Gender.GetDisplayName(),
                    DateOfBirth = customer.DateOfBirth?.ToString("yyyy-MM-dd"),
                    AddressLine1 = customer.AddressLine1,
                    AddressLine2 = customer.AddressLine2,
                    City = customer.City,
                    StateProvince = customer.StateProvince,
                    PostalCode = customer.PostalCode,
                    Country = customer.Country,
                    OrganizationName = customer.OrganizationName,
                    Occupation = customer.Occupation,
                    CustomerType = customer.CustomerType.GetDisplayName(),
                    CustomerSource = customer.CustomerSource.GetDisplayName(),
                    PreferredContactMethod = customer.PreferredContactMethod.GetDisplayName(),
                    IsMember = customer.IsMember,
                    MembershipStatus = MembershipStatus(customer),
                    MembershipNumber = customer.MembershipNumber,
                    MembershipStartDate = customer.MembershipStartDate?.ToString("yyyy-MM-dd"),
                    MembershipExpiryDate = customer.MembershipExpiryDate?.ToString("yyyy-MM-dd"),
                    LoyaltyPoints = customer.LoyaltyPoints,
                    OutstandingBalance = customer.OutstandingBalance,
                    CreditLimit = customer.CreditLimit,
                    CurrencySymbol = currencySymbol,
                    IsBlacklisted = customer.IsBlacklisted,
                    BlacklistReason = customer.BlacklistReason,
                    InternalNotes = customer.InternalNotes,
                    CustomerTags = customer.CustomerTags,
                    IsActive = customer.IsActive,
                    HasOnlineAccount = customer.HasOnlineAccount,
                    CreatedAtUtc = customer.CreatedAt,
                    LastVisitAtUtc = customer.LastVisitAt,
                    Metrics = new MobileCrmCustomerMetrics
                    {
                        TotalBookings = totalBookings,
                        CompletedBookings = completedBookings,
                        CancelledBookings = cancelledBookings,
                        OpenLeads = openLeads,
                        Opportunities = opportunityCount,
                        PipelineValue = pipelineValue,
                        TotalSpent = totalSpent
                    },
                    RecentBookings = bookingRows.Select(item => new MobileCrmCustomerBookingItem
                    {
                        BookingNumber = item.BookingNumber,
                        BookingDate = item.BookingDate.ToString("yyyy-MM-dd"),
                        StartTime = item.StartTime.ToString("HH:mm"),
                        EndTime = item.EndTime.ToString("HH:mm"),
                        CourtName = item.CourtName,
                        SportName = item.SportName,
                        Status = item.Status.GetDisplayName(),
                        TotalAmount = item.TotalAmount,
                        BalanceAmount = item.BalanceAmount
                    }).ToList(),
                    Opportunities = opportunityRows.Select(item => new MobileCrmRelatedOpportunityItem
                    {
                        Id = item.Id,
                        OpportunityNumber = item.OpportunityNumber,
                        Name = item.Name,
                        Stage = item.Stage.GetDisplayName(),
                        ExpectedValue = item.ExpectedValue,
                        ExpectedCloseDate = item.ExpectedCloseDate.ToString("yyyy-MM-dd"),
                        IsOverdue = item.Stage != OpportunityStage.Won
                            && item.Stage != OpportunityStage.Lost
                            && item.ExpectedCloseDate < today
                    }).ToList(),
                    Leads = leadRows.Select(item => new MobileCrmRelatedLeadItem
                    {
                        Id = item.Id,
                        LeadNumber = item.LeadNumber,
                        CustomerName = item.CustomerName,
                        Status = item.Status.GetDisplayName(),
                        Source = item.Source.GetDisplayName(),
                        CreatedAtUtc = item.CreatedAt
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmCustomerDetailResponse>.Ok(
                    "Customer loaded.", response));
            });
        }

        // One-letter avatar fallback used by the customer list.
        private static string Initials(string firstName, string lastName)
        {
            var first = string.IsNullOrWhiteSpace(firstName) ? string.Empty : firstName.Trim()[..1].ToUpperInvariant();
            var last = string.IsNullOrWhiteSpace(lastName) ? string.Empty : lastName.Trim()[..1].ToUpperInvariant();
            return first + last;
        }
    }
}
