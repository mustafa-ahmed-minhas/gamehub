using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Follow-up endpoints: open activities across leads and opportunities, grouped
    /// into overdue / due today / upcoming for the mobile CRM tab.
    /// </summary>
    public sealed partial class MobileCrmController
    {
        /// <summary>
        /// Lists every incomplete follow-up from lead and opportunity activities,
        /// combined into one due-ordered feed split into three buckets.
        /// </summary>
        [HttpGet("followups")]
        public async Task<IActionResult> GetFollowUps(CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmFollowUpGroupsResponse>();
            }

            return await RunAsync(userId.Value, "follow-ups", async () =>
            {
                var now = DateTime.UtcNow;
                var tomorrowStart = DateOnly.FromDateTime(now).ToDateTime(TimeOnly.MinValue).AddDays(1);

                var leadRows = await _db.LeadActivities.AsNoTracking()
                    .Where(item => item.FollowUpDueAt != null && !item.IsCompleted)
                    .Select(item => new
                    {
                        ActivityId = item.Id,
                        ParentId = item.LeadId,
                        Number = item.Lead.LeadNumber,
                        Customer = item.Lead.CustomerName,
                        item.Subject,
                        item.ActivityType,
                        DueAt = item.FollowUpDueAt!.Value,
                        Owner = item.Lead.AssignedToUser == null
                            ? null
                            : item.Lead.AssignedToUser.FirstName + " " + item.Lead.AssignedToUser.LastName
                    })
                    .ToListAsync(cancellationToken);
                var opportunityRows = await _db.OpportunityActivities.AsNoTracking()
                    .Where(item => item.FollowUpDueAt != null && !item.IsCompleted)
                    .Select(item => new
                    {
                        ActivityId = item.Id,
                        ParentId = item.OpportunityId,
                        Number = item.Opportunity.OpportunityNumber,
                        Customer = item.Opportunity.Lead.CustomerName,
                        item.Subject,
                        item.ActivityType,
                        DueAt = item.FollowUpDueAt!.Value,
                        Owner = item.Opportunity.AssignedToUser == null
                            ? null
                            : item.Opportunity.AssignedToUser.FirstName + " " + item.Opportunity.AssignedToUser.LastName
                    })
                    .ToListAsync(cancellationToken);

                var rows = leadRows.Select(item => new FollowUpRow(
                        item.ActivityId, "Lead", item.ParentId, item.Number, item.Customer,
                        item.Subject, item.ActivityType.GetDisplayName(), item.DueAt, item.Owner))
                    .Concat(opportunityRows.Select(item => new FollowUpRow(
                        item.ActivityId, "Opportunity", item.ParentId, item.Number, item.Customer,
                        item.Subject, item.ActivityType.GetDisplayName(), item.DueAt, item.Owner)))
                    .OrderBy(item => item.DueAt)
                    .ToList();

                var overdue = rows.Where(item => item.DueAt < now).ToList();
                var dueToday = rows.Where(item => item.DueAt >= now && item.DueAt < tomorrowStart).ToList();
                var upcoming = rows.Where(item => item.DueAt >= tomorrowStart).ToList();

                var response = new MobileCrmFollowUpGroupsResponse
                {
                    OverdueCount = overdue.Count,
                    DueTodayCount = dueToday.Count,
                    UpcomingCount = upcoming.Count,
                    Overdue = overdue.Select(item => MapFollowUp(item, now)).ToList(),
                    DueToday = dueToday.Select(item => MapFollowUp(item, now)).ToList(),
                    Upcoming = upcoming.Select(item => MapFollowUp(item, now)).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmFollowUpGroupsResponse>.Ok(
                    "Follow-ups loaded.", response));
            });
        }

        /// <summary>
        /// One follow-up activity; <paramref name="recordType"/> selects the lead or
        /// opportunity activity table, with the parent record exposed for navigation.
        /// </summary>
        [HttpGet("followups/{recordType}/{activityId:int}")]
        public async Task<IActionResult> GetFollowUp(
            string recordType,
            int activityId,
            CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmFollowUpDetailResponse>();
            }

            var isLead = string.Equals(recordType, "lead", StringComparison.OrdinalIgnoreCase);
            var isOpportunity = string.Equals(recordType, "opportunity", StringComparison.OrdinalIgnoreCase);
            if (!isLead && !isOpportunity)
            {
                return BadRequest(MobileApiResponse<MobileCrmFollowUpDetailResponse>.Fail(
                    "The follow-up record type must be lead or opportunity."));
            }

            return await RunAsync(userId.Value, "follow-up detail", async () =>
            {
                if (isLead)
                {
                    var activity = await _db.LeadActivities.AsNoTracking()
                        .Include(item => item.Lead).ThenInclude(lead => lead.AssignedToUser)
                        .Include(item => item.CreatedByUser)
                        .FirstOrDefaultAsync(item => item.Id == activityId, cancellationToken);

                    if (activity is null)
                    {
                        return NotFound(MobileApiResponse<MobileCrmFollowUpDetailResponse>.Fail(
                            "Follow-up not found."));
                    }

                    var response = new MobileCrmFollowUpDetailResponse
                    {
                        ActivityId = activity.Id,
                        RecordType = "Lead",
                        ActivityType = activity.ActivityType.GetDisplayName(),
                        Subject = activity.Subject,
                        Description = activity.Description,
                        ActivityDateUtc = activity.ActivityDate,
                        DueAtUtc = activity.FollowUpDueAt,
                        IsCompleted = activity.IsCompleted,
                        CreatedAtUtc = activity.CreatedAt,
                        UpdatedAtUtc = activity.UpdatedAt,
                        Owner = UserName(activity.Lead.AssignedToUser),
                        CreatedBy = UserName(activity.CreatedByUser) ?? "System",
                        ParentId = activity.LeadId,
                        ParentNumber = activity.Lead.LeadNumber,
                        ParentCustomer = activity.Lead.CustomerName,
                        ParentStatus = activity.Lead.Status.GetDisplayName(),
                        ParentStage = null,
                        ParentAssignedTo = UserName(activity.Lead.AssignedToUser),
                        LeadId = activity.LeadId,
                        CustomerId = activity.Lead.CustomerId
                    };

                    return Ok(MobileApiResponse<MobileCrmFollowUpDetailResponse>.Ok(
                        "Follow-up loaded.", response));
                }

                var opportunityActivity = await _db.OpportunityActivities.AsNoTracking()
                    .Include(item => item.Opportunity).ThenInclude(opportunity => opportunity.Lead)
                    .Include(item => item.Opportunity).ThenInclude(opportunity => opportunity.AssignedToUser)
                    .Include(item => item.CreatedByUser)
                    .FirstOrDefaultAsync(item => item.Id == activityId, cancellationToken);

                if (opportunityActivity is null)
                {
                    return NotFound(MobileApiResponse<MobileCrmFollowUpDetailResponse>.Fail(
                        "Follow-up not found."));
                }

                var opportunity = opportunityActivity.Opportunity;
                var opportunityResponse = new MobileCrmFollowUpDetailResponse
                {
                    ActivityId = opportunityActivity.Id,
                    RecordType = "Opportunity",
                    ActivityType = opportunityActivity.ActivityType.GetDisplayName(),
                    Subject = opportunityActivity.Subject,
                    Description = opportunityActivity.Description,
                    ActivityDateUtc = opportunityActivity.ActivityDate,
                    DueAtUtc = opportunityActivity.FollowUpDueAt,
                    IsCompleted = opportunityActivity.IsCompleted,
                    CreatedAtUtc = opportunityActivity.CreatedAt,
                    UpdatedAtUtc = opportunityActivity.UpdatedAt,
                    Owner = UserName(opportunity.AssignedToUser),
                    CreatedBy = UserName(opportunityActivity.CreatedByUser) ?? "System",
                    ParentId = opportunity.Id,
                    ParentNumber = opportunity.OpportunityNumber,
                    ParentCustomer = opportunity.Lead.CustomerName,
                    ParentStatus = null,
                    ParentStage = opportunity.Stage.GetDisplayName(),
                    ParentAssignedTo = UserName(opportunity.AssignedToUser),
                    LeadId = opportunity.LeadId,
                    CustomerId = opportunity.CustomerId ?? opportunity.Lead.CustomerId
                };

                return Ok(MobileApiResponse<MobileCrmFollowUpDetailResponse>.Ok(
                    "Follow-up loaded.", opportunityResponse));
            });
        }

        // Projects a lead or opportunity activity into the shared follow-up list shape,
        // flagging anything already past due relative to the request time.
        private static MobileCrmFollowUpListItem MapFollowUp(FollowUpRow item, DateTime now) =>
            new()
            {
                ActivityId = item.ActivityId,
                RecordType = item.RecordType,
                ParentId = item.ParentId,
                Number = item.Number,
                Customer = item.Customer,
                Subject = item.Subject,
                ActivityType = item.ActivityType,
                DueAtUtc = item.DueAt,
                IsOverdue = item.DueAt < now,
                Owner = item.Owner
            };

        // Normalised row so lead and opportunity activities can be merged and sorted together.
        private sealed record FollowUpRow(
            int ActivityId,
            string RecordType,
            int ParentId,
            string Number,
            string Customer,
            string Subject,
            string ActivityType,
            DateTime DueAt,
            string? Owner);
    }
}
