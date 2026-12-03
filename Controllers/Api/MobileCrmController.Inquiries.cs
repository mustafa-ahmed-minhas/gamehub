using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    /// <summary>
    /// Website inquiry endpoint: leads submitted through the public site, searchable
    /// and filterable by lead status for the mobile CRM "inquiries" tab.
    /// </summary>
    public sealed partial class MobileCrmController
    {
        /// <summary>Paginated website inquiries with age in days for triage.</summary>
        [HttpGet("inquiries")]
        public async Task<IActionResult> GetInquiries(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileCrmInquiryPageResponse>();
            }

            LeadStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<LeadStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileCrmInquiryPageResponse>.Fail(
                        "The inquiry status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            return await RunAsync(userId.Value, "website inquiries", async () =>
            {
                var now = DateTime.UtcNow;
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);

                var query = _db.Leads.AsNoTracking()
                    .Where(item => item.IsWebsiteInquiry && item.IsActive);
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.LeadNumber.ToLower().Contains(lowered)
                        || item.CustomerName.ToLower().Contains(lowered)
                        || (item.Email != null && item.Email.ToLower().Contains(lowered))
                        || (item.Phone != null && item.Phone.Contains(lowered))
                        || (item.InquirySubject != null && item.InquirySubject.ToLower().Contains(lowered))
                        || (item.PublicReferenceNumber != null
                            && item.PublicReferenceNumber.ToLower().Contains(lowered)));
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
                        item.InquirySubject,
                        item.Status,
                        item.Priority,
                        item.PublicReferenceNumber,
                        SubmittedBy = item.SubmittedByCustomer == null
                            ? null
                            : item.SubmittedByCustomer.FirstName + " " + item.SubmittedByCustomer.LastName,
                        item.CreatedAt
                    })
                    .ToListAsync(cancellationToken);

                var response = new MobileCrmInquiryPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    Items = rows.Select(item => new MobileCrmInquiryListItem
                    {
                        Id = item.Id,
                        LeadNumber = item.LeadNumber,
                        CustomerName = item.CustomerName,
                        Email = item.Email,
                        Phone = item.Phone,
                        InquirySubject = item.InquirySubject,
                        Status = item.Status.GetDisplayName(),
                        Priority = item.Priority.GetDisplayName(),
                        PublicReferenceNumber = item.PublicReferenceNumber,
                        SubmittedBy = string.IsNullOrWhiteSpace(item.SubmittedBy) ? null : item.SubmittedBy,
                        CreatedAtUtc = item.CreatedAt,
                        DaysOpen = Math.Max(0, (now.Date - item.CreatedAt.Date).Days)
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileCrmInquiryPageResponse>.Ok(
                    "Website inquiries loaded.", response));
            });
        }
    }
}
