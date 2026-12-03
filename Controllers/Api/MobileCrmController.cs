using System.Security.Claims;
using GameHub.Data;
using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Entities;
using GameHub.Models.Enums;
using GameHub.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Read-only CRM API for the mobile admin app. Every figure is derived with the
    /// same predicates as the MVC CRM screens; only the JSON projections differ.
    /// Endpoints are grouped into partial files per CRM section.
    /// </summary>
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = nameof(UserRole.Admin))]
    [ApiController]
    [Route("api/mobile/crm")]
    [Produces("application/json")]
    public sealed partial class MobileCrmController : ControllerBase
    {
        private static readonly LeadStatus[] OpenLeadStatuses =
        {
            LeadStatus.New, LeadStatus.Contacted, LeadStatus.FollowUp,
            LeadStatus.Pending, LeadStatus.Qualified
        };

        private static readonly OpportunityStage[] OpenStages =
        {
            OpportunityStage.Qualification, OpportunityStage.NeedsAnalysis,
            OpportunityStage.ProposalPreparation, OpportunityStage.ProposalSent,
            OpportunityStage.Negotiation, OpportunityStage.OnHold
        };

        private readonly ApplicationDbContext _db;
        private readonly IWebsiteInquiryNotifier _websiteInquiryNotifier;
        private readonly ILogger<MobileCrmController> _logger;

        public MobileCrmController(
            ApplicationDbContext db,
            IWebsiteInquiryNotifier websiteInquiryNotifier,
            ILogger<MobileCrmController> logger)
        {
            _db = db;
            _websiteInquiryNotifier = websiteInquiryNotifier;
            _logger = logger;
        }

        /// <summary>
        /// CRM home tab: lead/opportunity counts, pipeline values, follow-up workload,
        /// website inquiries and recent records for the mobile dashboard cards.
        /// </summary>
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview(CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmOverviewResponse>();
            }

            return await RunAsync(userId.Value, "CRM overview", async () =>
            {
                var now = DateTime.UtcNow;
                var today = DateOnly.FromDateTime(now);
                var todayStart = today.ToDateTime(TimeOnly.MinValue);
                var tomorrowStart = todayStart.AddDays(1);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var openLeads = _db.Leads.AsNoTracking()
                    .Where(item => item.IsActive && OpenLeadStatuses.Contains(item.Status));
                var openPipeline = _db.Opportunities.AsNoTracking()
                    .Where(item => item.IsActive
                        && item.Stage != OpportunityStage.Won
                        && item.Stage != OpportunityStage.Lost);

                var openLeadCount = await openLeads.CountAsync(cancellationToken);
                var newLeads = await _db.Leads.AsNoTracking()
                    .CountAsync(item => item.IsActive && item.Status == LeadStatus.New, cancellationToken);
                var qualifiedLeads = await _db.Leads.AsNoTracking()
                    .CountAsync(item => item.IsActive && item.Status == LeadStatus.Qualified, cancellationToken);
                var convertedLeads = await _db.Leads.AsNoTracking()
                    .CountAsync(item => item.IsActive && item.IsConverted, cancellationToken);
                var totalLeads = await _db.Leads.AsNoTracking()
                    .CountAsync(item => item.IsActive, cancellationToken);

                var openOpportunityCount = await openPipeline.CountAsync(cancellationToken);
                var pipelineValue = await openPipeline
                    .SumAsync(item => (decimal?)item.ExpectedValue, cancellationToken) ?? 0;
                var weightedPipeline = await openPipeline
                    .SumAsync(item => (decimal?)(item.ExpectedValue * item.ProbabilityPercentage / 100m), cancellationToken) ?? 0;
                var wonOpportunities = await _db.Opportunities.AsNoTracking()
                    .CountAsync(item => item.IsActive && item.Stage == OpportunityStage.Won, cancellationToken);
                var overdueOpportunities = await openPipeline
                    .CountAsync(item => item.ExpectedCloseDate < today, cancellationToken);

                var overdueFollowUps = await _db.LeadActivities.AsNoTracking()
                        .CountAsync(item => item.FollowUpDueAt != null && !item.IsCompleted && item.FollowUpDueAt < now, cancellationToken)
                    + await _db.OpportunityActivities.AsNoTracking()
                        .CountAsync(item => item.FollowUpDueAt != null && !item.IsCompleted && item.FollowUpDueAt < now, cancellationToken);
                var followUpsDueToday = await _db.LeadActivities.AsNoTracking()
                        .CountAsync(item => item.FollowUpDueAt != null && !item.IsCompleted
                            && item.FollowUpDueAt >= todayStart && item.FollowUpDueAt < tomorrowStart, cancellationToken)
                    + await _db.OpportunityActivities.AsNoTracking()
                        .CountAsync(item => item.FollowUpDueAt != null && !item.IsCompleted
                            && item.FollowUpDueAt >= todayStart && item.FollowUpDueAt < tomorrowStart, cancellationToken);

                var activeCustomers = await _db.Customers.AsNoTracking()
                    .CountAsync(item => item.IsActive, cancellationToken);
                var newWebsiteInquiries = await _websiteInquiryNotifier.GetUnreviewedCountAsync();

                var recentLeadRows = await _db.Leads.AsNoTracking()
                    .Where(item => item.IsActive)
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

                var opportunityRows = await openPipeline
                    .OrderByDescending(item => item.ExpectedValue)
                    .Take(5)
                    .Select(item => new
                    {
                        item.Id,
                        item.OpportunityNumber,
                        item.Name,
                        CustomerName = item.Customer != null
                            ? item.Customer.FirstName + " " + item.Customer.LastName
                            : item.Lead.CustomerName,
                        item.Stage,
                        item.ExpectedValue,
                        item.ProbabilityPercentage,
                        item.ExpectedCloseDate
                    })
                    .ToListAsync(cancellationToken);

                var leadFollowUpRows = await _db.LeadActivities.AsNoTracking()
                    .Where(item => item.FollowUpDueAt != null && !item.IsCompleted)
                    .OrderBy(item => item.FollowUpDueAt)
                    .Take(6)
                    .Select(item => new
                    {
                        ActivityId = item.Id,
                        ParentId = item.LeadId,
                        Number = item.Lead.LeadNumber,
                        Customer = item.Lead.CustomerName,
                        item.Subject,
                        DueAt = item.FollowUpDueAt!.Value
                    })
                    .ToListAsync(cancellationToken);
                var opportunityFollowUpRows = await _db.OpportunityActivities.AsNoTracking()
                    .Where(item => item.FollowUpDueAt != null && !item.IsCompleted)
                    .OrderBy(item => item.FollowUpDueAt)
                    .Take(6)
                    .Select(item => new
                    {
                        ActivityId = item.Id,
                        ParentId = item.OpportunityId,
                        Number = item.Opportunity.OpportunityNumber,
                        Customer = item.Opportunity.Lead.CustomerName,
                        item.Subject,
                        DueAt = item.FollowUpDueAt!.Value
                    })
                    .ToListAsync(cancellationToken);

                var followUpRows = leadFollowUpRows
                    .Select(item => new
                    {
                        RecordType = "Lead", item.ActivityId, item.ParentId,
                        item.Number, item.Customer, item.Subject, item.DueAt
                    })
                    .Concat(opportunityFollowUpRows
                        .Select(item => new
                        {
                            RecordType = "Opportunity", item.ActivityId, item.ParentId,
                            item.Number, item.Customer, item.Subject, item.DueAt
                        }))
                    .OrderBy(item => item.DueAt)
                    .Take(6)
                    .ToList();

                var response = new MobileCrmOverviewResponse
                {
                    CurrencySymbol = currencySymbol,
                    GeneratedAtUtc = now,
                    Metrics = new MobileCrmMetrics
                    {
                        OpenLeads = openLeadCount,
                        NewLeads = newLeads,
                        QualifiedLeads = qualifiedLeads,
                        ConvertedLeads = convertedLeads,
                        ConversionRate = totalLeads == 0
                            ? 0
                            : Math.Round(convertedLeads * 100m / totalLeads, 1),
                        NewWebsiteInquiries = newWebsiteInquiries,
                        OpenOpportunities = openOpportunityCount,
                        PipelineValue = pipelineValue,
                        WeightedPipeline = weightedPipeline,
                        WonOpportunities = wonOpportunities,
                        OverdueOpportunities = overdueOpportunities,
                        OverdueFollowUps = overdueFollowUps,
                        FollowUpsDueToday = followUpsDueToday,
                        ActiveCustomers = activeCustomers
                    },
                    RecentLeads = recentLeadRows.Select(item => new MobileCrmLeadItem
                    {
                        Id = item.Id,
                        LeadNumber = item.LeadNumber,
                        CustomerName = item.CustomerName,
                        Status = item.Status.GetDisplayName(),
                        Source = item.Source.GetDisplayName(),
                        DaysOpen = Math.Max(0, (now.Date - item.CreatedAt.Date).Days),
                        CreatedAtUtc = item.CreatedAt
                    }).ToList(),
                    OpenOpportunities = opportunityRows.Select(item => new MobileCrmOpportunityItem
                    {
                        Id = item.Id,
                        OpportunityNumber = item.OpportunityNumber,
                        Name = item.Name,
                        CustomerName = item.CustomerName,
                        Stage = item.Stage.GetDisplayName(),
                        ExpectedValue = item.ExpectedValue,
                        ProbabilityPercentage = item.ProbabilityPercentage,
                        ExpectedCloseDate = item.ExpectedCloseDate.ToString("yyyy-MM-dd"),
                        IsOverdue = item.ExpectedCloseDate < today
                    }).ToList(),
                    FollowUps = followUpRows.Select(item => new MobileCrmFollowUpItem
                    {
                        ActivityId = item.ActivityId,
                        ParentId = item.ParentId,
                        RecordType = item.RecordType,
                        Number = item.Number,
                        Customer = item.Customer,
                        Subject = item.Subject,
                        DueAtUtc = item.DueAt,
                        IsOverdue = item.DueAt < now
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmOverviewResponse>.Ok("CRM overview loaded.", response));
            });
        }

        // Re-reads the token's user so an account deactivated after sign-in loses API
        // access immediately instead of waiting for the token to expire.
        private async Task<int?> ResolveActiveUserIdAsync(CancellationToken cancellationToken)
        {
            var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdValue, out var userId))
            {
                return null;
            }

            var isActive = await _db.Users.AsNoTracking()
                .Where(item => item.Id == userId)
                .Select(item => item.IsActive)
                .FirstOrDefaultAsync(cancellationToken);

            return isActive ? userId : null;
        }

        // Wraps each endpoint body so unexpected failures become the standard JSON
        // error envelope (client cancellations still propagate).
        private async Task<IActionResult> RunAsync(
            int userId,
            string operation,
            Func<Task<IActionResult>> work)
        {
            try
            {
                return await work();
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception exception)
            {
                _logger.LogError(exception,
                    "Unexpected error while loading mobile CRM {Operation} for user {UserId}.",
                    operation, userId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    MobileApiResponse<object>.Fail("Something went wrong. Please try again later."));
            }
        }

        private IActionResult SessionExpired<T>() =>
            Unauthorized(MobileApiResponse<T>.Fail(
                "Your session is no longer valid. Please sign in again."));

        private async Task<string> GetCurrencySymbolAsync(CancellationToken cancellationToken)
        {
            var settings = await _db.SystemSettings.AsNoTracking()
                .FirstOrDefaultAsync(cancellationToken);
            return string.IsNullOrWhiteSpace(settings?.CurrencySymbol)
                ? "Rs"
                : settings!.CurrencySymbol!;
        }

        // Only the page sizes the mobile app offers are accepted; anything else falls back to 10.
        private static (int Page, int PageSize) NormalizePage(int page, int pageSize)
        {
            var normalizedSize = pageSize is 10 or 25 or 50 ? pageSize : 10;
            return (Math.Max(page, 1), normalizedSize);
        }

        private static string? NormalizeSearch(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrWhiteSpace(trimmed) ? null : trimmed;
        }

        // Case-insensitive parse that also rejects numeric strings and undefined values.
        private static bool TryParseEnum<TEnum>(string? value, out TEnum result)
            where TEnum : struct, Enum
        {
            result = default;
            return !string.IsNullOrWhiteSpace(value)
                && Enum.TryParse(value, true, out result)
                && Enum.IsDefined(result);
        }

        private static string? UserName(User? user) =>
            user is null ? null : $"{user.FirstName} {user.LastName}".Trim();

        private static string CustomerName(Customer? customer) =>
            customer is null ? string.Empty : $"{customer.FirstName} {customer.LastName}".Trim();

        // Membership label follows the same expiry rule as the MVC customer screens.
        private static string MembershipStatus(Customer customer)
        {
            if (!customer.IsMember)
            {
                return "Non-Member";
            }

            return customer.MembershipExpiryDate.HasValue
                && customer.MembershipExpiryDate.Value < DateOnly.FromDateTime(DateTime.UtcNow)
                ? "Expired"
                : "Active Member";
        }
    }
}
