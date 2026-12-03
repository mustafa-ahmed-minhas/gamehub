using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Opportunity endpoints: a stage-filtered pipeline list with open/weighted
    /// pipeline summaries, and a full opportunity detail view.
    /// </summary>
    public sealed partial class MobileCrmController
    {
        /// <summary>
        /// Paginated opportunities plus a pipeline board summary (count/value per open
        /// stage, weighted value and overdue count) for the "opportunities" tab.
        /// </summary>
        [HttpGet("opportunities")]
        public async Task<IActionResult> GetOpportunities(
            [FromQuery] string? search,
            [FromQuery] string? stage,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmOpportunityPageResponse>();
            }

            OpportunityStage? stageFilter = null;
            if (!string.IsNullOrWhiteSpace(stage))
            {
                if (!TryParseEnum<OpportunityStage>(stage, out var parsedStage))
                {
                    return BadRequest(MobileApiResponse<MobileCrmOpportunityPageResponse>.Fail(
                        "The opportunity stage filter is not recognised."));
                }
                stageFilter = parsedStage;
            }

            return await RunAsync(userId.Value, "opportunities", async () =>
            {
                var now = DateTime.UtcNow;
                var today = DateOnly.FromDateTime(now);
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);

                var query = _db.Opportunities.AsNoTracking().AsQueryable();
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.OpportunityNumber.ToLower().Contains(lowered)
                        || item.Name.ToLower().Contains(lowered)
                        || item.Lead.LeadNumber.ToLower().Contains(lowered)
                        || item.Lead.CustomerName.ToLower().Contains(lowered)
                        || (item.Tags != null && item.Tags.ToLower().Contains(lowered)));
                }
                if (stageFilter.HasValue)
                {
                    query = query.Where(item => item.Stage == stageFilter.Value);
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
                        item.OpportunityNumber,
                        item.Name,
                        CustomerName = item.Customer != null
                            ? item.Customer.FirstName + " " + item.Customer.LastName
                            : item.Lead.CustomerName,
                        item.Type,
                        item.Stage,
                        item.ExpectedValue,
                        item.ProbabilityPercentage,
                        item.ExpectedCloseDate,
                        AssignedTo = item.AssignedToUser == null
                            ? null
                            : item.AssignedToUser.FirstName + " " + item.AssignedToUser.LastName,
                        item.NextFollowUpAt
                    })
                    .ToListAsync(cancellationToken);

                var openPipeline = _db.Opportunities.AsNoTracking()
                    .Where(item => item.IsActive
                        && item.Stage != OpportunityStage.Won
                        && item.Stage != OpportunityStage.Lost);
                var stageGroups = await openPipeline
                    .GroupBy(item => item.Stage)
                    .Select(group => new
                    {
                        Stage = group.Key,
                        Count = group.Count(),
                        Value = group.Sum(item => item.ExpectedValue)
                    })
                    .ToListAsync(cancellationToken);

                var openCount = stageGroups.Sum(group => group.Count);
                var pipelineValue = stageGroups.Sum(group => group.Value);
                var weightedPipeline = await openPipeline
                    .SumAsync(item => (decimal?)(item.ExpectedValue * item.ProbabilityPercentage / 100m),
                        cancellationToken) ?? 0;
                var overdueCount = await openPipeline
                    .CountAsync(item => item.ExpectedCloseDate < today, cancellationToken);

                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);
                var response = new MobileCrmOpportunityPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Summary = new MobileCrmOpportunitySummary
                    {
                        OpenCount = openCount,
                        PipelineValue = pipelineValue,
                        WeightedPipeline = weightedPipeline,
                        OverdueCount = overdueCount
                    },
                    Pipeline = OpenStages.Select(stageValue =>
                    {
                        var group = stageGroups.FirstOrDefault(item => item.Stage == stageValue);
                        return new MobileCrmPipelineStageItem
                        {
                            Stage = stageValue.ToString(),
                            Label = stageValue.GetDisplayName(),
                            Count = group?.Count ?? 0,
                            Value = group?.Value ?? 0
                        };
                    }).ToList(),
                    Items = rows.Select(item => new MobileCrmOpportunityListItem
                    {
                        Id = item.Id,
                        OpportunityNumber = item.OpportunityNumber,
                        Name = item.Name,
                        CustomerName = item.CustomerName,
                        Type = item.Type.GetDisplayName(),
                        Stage = item.Stage.GetDisplayName(),
                        ExpectedValue = item.ExpectedValue,
                        WeightedValue = Math.Round(
                            item.ExpectedValue * item.ProbabilityPercentage / 100m, 2),
                        ProbabilityPercentage = item.ProbabilityPercentage,
                        ExpectedCloseDate = item.ExpectedCloseDate.ToString("yyyy-MM-dd"),
                        IsOverdue = item.Stage != OpportunityStage.Won
                            && item.Stage != OpportunityStage.Lost
                            && item.ExpectedCloseDate < today,
                        AssignedTo = string.IsNullOrWhiteSpace(item.AssignedTo) ? null : item.AssignedTo,
                        NextFollowUpAtUtc = item.NextFollowUpAt
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmOpportunityPageResponse>.Ok(
                    "Opportunities loaded.", response));
            });
        }

        /// <summary>Single opportunity with linked lead/customer, value terms and activities.</summary>
        [HttpGet("opportunities/{id:int}")]
        public async Task<IActionResult> GetOpportunity(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmOpportunityDetailResponse>();
            }

            return await RunAsync(userId.Value, "opportunity detail", async () =>
            {
                var opportunity = await _db.Opportunities.AsNoTracking()
                    .Include(item => item.Lead)
                    .Include(item => item.Customer)
                    .Include(item => item.Sport)
                    .Include(item => item.Facility)
                    .Include(item => item.Court)
                    .Include(item => item.MembershipPlan)
                    .Include(item => item.AssignedToUser)
                    .Include(item => item.Activities).ThenInclude(activity => activity.CreatedByUser)
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

                if (opportunity is null)
                {
                    return NotFound(MobileApiResponse<MobileCrmOpportunityDetailResponse>.Fail(
                        "Opportunity not found."));
                }

                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);
                var response = new MobileCrmOpportunityDetailResponse
                {
                    Id = opportunity.Id,
                    OpportunityNumber = opportunity.OpportunityNumber,
                    Name = opportunity.Name,
                    Type = opportunity.Type.GetDisplayName(),
                    Stage = opportunity.Stage.GetDisplayName(),
                    CurrencySymbol = currencySymbol,
                    ExpectedValue = opportunity.ExpectedValue,
                    WeightedValue = opportunity.WeightedValue,
                    ProbabilityPercentage = opportunity.ProbabilityPercentage,
                    ExpectedCloseDate = opportunity.ExpectedCloseDate.ToString("yyyy-MM-dd"),
                    ActualCloseDate = opportunity.ActualCloseDate?.ToString("yyyy-MM-dd"),
                    IsOverdue = opportunity.IsOverdue,
                    CustomerRequirement = opportunity.CustomerRequirement,
                    ProposedSolution = opportunity.ProposedSolution,
                    CompetitorInformation = opportunity.CompetitorInformation,
                    LossReason = opportunity.LossReason,
                    Tags = opportunity.Tags,
                    QuotationCreated = opportunity.QuotationCreated,
                    IsActive = opportunity.IsActive,
                    CreatedAtUtc = opportunity.CreatedAt,
                    UpdatedAtUtc = opportunity.UpdatedAt,
                    WonAtUtc = opportunity.WonAt,
                    LostAtUtc = opportunity.LostAt,
                    NextFollowUpAtUtc = opportunity.NextFollowUpAt,
                    AssignedTo = UserName(opportunity.AssignedToUser),
                    SportName = opportunity.Sport?.Name,
                    FacilityName = opportunity.Facility?.Name,
                    CourtName = opportunity.Court?.Name,
                    MembershipPlanName = opportunity.MembershipPlan?.Name,
                    Lead = new MobileCrmLeadSummary
                    {
                        Id = opportunity.Lead.Id,
                        LeadNumber = opportunity.Lead.LeadNumber,
                        CustomerName = opportunity.Lead.CustomerName,
                        Email = opportunity.Lead.Email,
                        Phone = opportunity.Lead.Phone,
                        Status = opportunity.Lead.Status.GetDisplayName()
                    },
                    Customer = opportunity.Customer is null
                        ? null
                        : new MobileCrmCustomerSummary
                        {
                            Id = opportunity.Customer.Id,
                            CustomerCode = opportunity.Customer.CustomerCode,
                            FullName = CustomerName(opportunity.Customer),
                            Email = opportunity.Customer.Email,
                            Phone = opportunity.Customer.PrimaryPhone
                        },
                    Activities = opportunity.Activities
                        .OrderByDescending(item => item.ActivityDate)
                        .ThenByDescending(item => item.Id)
                        .Select(item => new MobileCrmActivityItem
                        {
                            Id = item.Id,
                            Type = item.ActivityType.GetDisplayName(),
                            Subject = item.Subject,
                            Description = item.Description,
                            ActivityDateUtc = item.ActivityDate,
                            FollowUpDueAtUtc = item.FollowUpDueAt,
                            IsCompleted = item.IsCompleted,
                            CreatedBy = UserName(item.CreatedByUser) ?? "System",
                            CreatedAtUtc = item.CreatedAt
                        })
                        .ToList()
                };

                return Ok(MobileApiResponse<MobileCrmOpportunityDetailResponse>.Ok(
                    "Opportunity loaded.", response));
            });
        }
    }
}
