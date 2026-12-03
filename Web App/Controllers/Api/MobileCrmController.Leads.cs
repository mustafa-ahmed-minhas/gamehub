using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Lead endpoints: a searchable, status-filtered pipeline list and a full lead
    /// profile with its activity history for the mobile CRM tab.
    /// </summary>
    public sealed partial class MobileCrmController
    {
        /// <summary>Paginated lead list with owner, priority and follow-up state.</summary>
        [HttpGet("leads")]
        public async Task<IActionResult> GetLeads(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmLeadPageResponse>();
            }

            LeadStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<LeadStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileCrmLeadPageResponse>.Fail(
                        "The lead status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            return await RunAsync(userId.Value, "leads", async () =>
            {
                var now = DateTime.UtcNow;
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);

                var query = _db.Leads.AsNoTracking().AsQueryable();
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.LeadNumber.ToLower().Contains(lowered)
                        || item.CustomerName.ToLower().Contains(lowered)
                        || (item.Email != null && item.Email.ToLower().Contains(lowered))
                        || (item.Phone != null && item.Phone.Contains(lowered))
                        || (item.WhatsAppNumber != null && item.WhatsAppNumber.Contains(lowered))
                        || (item.OrganizationName != null && item.OrganizationName.ToLower().Contains(lowered))
                        || (item.InquirySubject != null && item.InquirySubject.ToLower().Contains(lowered))
                        || (item.Tags != null && item.Tags.ToLower().Contains(lowered)));
                }
                if (statusFilter.HasValue)
                {
                    query = query.Where(item => item.Status == statusFilter.Value);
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
                        item.LeadNumber,
                        item.CustomerName,
                        item.Email,
                        item.Phone,
                        item.OrganizationName,
                        item.Source,
                        item.Status,
                        item.Priority,
                        AssignedTo = item.AssignedToUser == null
                            ? null
                            : item.AssignedToUser.FirstName + " " + item.AssignedToUser.LastName,
                        item.NextFollowUpAt,
                        item.CreatedAt,
                        item.IsWebsiteInquiry,
                        item.IsConverted,
                        item.ConvertedOpportunityId
                    })
                    .ToListAsync(cancellationToken);

                var response = new MobileCrmLeadPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    Items = rows.Select(item => new MobileCrmLeadListItem
                    {
                        Id = item.Id,
                        LeadNumber = item.LeadNumber,
                        CustomerName = item.CustomerName,
                        Email = item.Email,
                        Phone = item.Phone,
                        OrganizationName = item.OrganizationName,
                        Source = item.Source.GetDisplayName(),
                        Status = item.Status.GetDisplayName(),
                        Priority = item.Priority.GetDisplayName(),
                        AssignedTo = string.IsNullOrWhiteSpace(item.AssignedTo) ? null : item.AssignedTo,
                        NextFollowUpAtUtc = item.NextFollowUpAt,
                        CreatedAtUtc = item.CreatedAt,
                        DaysOpen = Math.Max(0, (now.Date - item.CreatedAt.Date).Days),
                        IsWebsiteInquiry = item.IsWebsiteInquiry,
                        IsConverted = item.IsConverted,
                        ConvertedOpportunityId = item.ConvertedOpportunityId
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmLeadPageResponse>.Ok("Leads loaded.", response));
            });
        }

        /// <summary>Single lead with preferences, conversion state and its activities.</summary>
        [HttpGet("leads/{id:int}")]
        public async Task<IActionResult> GetLead(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmLeadDetailResponse>();
            }

            return await RunAsync(userId.Value, "lead detail", async () =>
            {
                var lead = await _db.Leads.AsNoTracking()
                    .Include(item => item.Customer)
                    .Include(item => item.Sport)
                    .Include(item => item.Facility)
                    .Include(item => item.Court)
                    .Include(item => item.MembershipPlan)
                    .Include(item => item.AssignedToUser)
                    .Include(item => item.Activities).ThenInclude(activity => activity.CreatedByUser)
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

                if (lead is null)
                {
                    return NotFound(MobileApiResponse<MobileCrmLeadDetailResponse>.Fail("Lead not found."));
                }

                var now = DateTime.UtcNow;
                var response = new MobileCrmLeadDetailResponse
                {
                    Id = lead.Id,
                    LeadNumber = lead.LeadNumber,
                    CustomerName = lead.CustomerName,
                    Email = lead.Email,
                    Phone = lead.Phone,
                    WhatsAppNumber = lead.WhatsAppNumber,
                    OrganizationName = lead.OrganizationName,
                    Source = lead.Source.GetDisplayName(),
                    ServiceInterest = lead.ServiceInterest.GetDisplayName(),
                    SportName = lead.Sport?.Name,
                    FacilityName = lead.Facility?.Name,
                    CourtName = lead.Court?.Name,
                    MembershipPlanName = lead.MembershipPlan?.Name,
                    PreferredDate = lead.PreferredDate?.ToString("yyyy-MM-dd"),
                    PreferredStartTime = lead.PreferredStartTime?.ToString("HH:mm"),
                    ExpectedPlayerCount = lead.ExpectedPlayerCount,
                    InquirySubject = lead.InquirySubject,
                    InquiryDetails = lead.InquiryDetails,
                    AssignedTo = UserName(lead.AssignedToUser),
                    Status = lead.Status.GetDisplayName(),
                    Priority = lead.Priority.GetDisplayName(),
                    NextFollowUpAtUtc = lead.NextFollowUpAt,
                    LastContactedAtUtc = lead.LastContactedAt,
                    QualificationNotes = lead.QualificationNotes,
                    DisqualificationReason = lead.DisqualificationReason,
                    InternalNotes = lead.InternalNotes,
                    Tags = lead.Tags,
                    IsConverted = lead.IsConverted,
                    ConvertedOpportunityId = lead.ConvertedOpportunityId,
                    QualifiedAtUtc = lead.QualifiedAt,
                    DisqualifiedAtUtc = lead.DisqualifiedAt,
                    ConvertedAtUtc = lead.ConvertedAt,
                    IsWebsiteInquiry = lead.IsWebsiteInquiry,
                    PublicReferenceNumber = lead.PublicReferenceNumber,
                    CustomerId = lead.CustomerId,
                    CustomerCode = lead.Customer?.CustomerCode,
                    CreatedAtUtc = lead.CreatedAt,
                    DaysOpen = Math.Max(0, (now.Date - lead.CreatedAt.Date).Days),
                    Activities = lead.Activities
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

                return Ok(MobileApiResponse<MobileCrmLeadDetailResponse>.Ok("Lead loaded.", response));
            });
        }
    }
}
