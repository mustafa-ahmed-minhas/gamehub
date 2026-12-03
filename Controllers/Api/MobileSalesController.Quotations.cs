using GameHub.Helpers;
using GameHub.Models.Api;
using GameHub.Models.Enums;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Controllers.Api
{
    // Quotation endpoints: a filtered list (validity tab, status, free-text search) with
    // summary counts, and a full detail view including line items.
    public sealed partial class MobileSalesController
    {
        [HttpGet("quotations")]
        public async Task<IActionResult> GetQuotations(
            [FromQuery] string? search,
            [FromQuery] string? status,
            [FromQuery] string? validity,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken cancellationToken = default)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesQuotationPageResponse>();
            }

            SalesQuotationStatus? statusFilter = null;
            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!TryParseEnum<SalesQuotationStatus>(status, out var parsedStatus))
                {
                    return BadRequest(MobileApiResponse<MobileSalesQuotationPageResponse>.Fail(
                        "The quotation status filter is not recognised."));
                }
                statusFilter = parsedStatus;
            }

            var validityFilter = NormalizeSearch(validity)?.ToLowerInvariant();
            if (validityFilter is not null and not ("valid" or "expiring" or "expired" or "ready"))
            {
                return BadRequest(MobileApiResponse<MobileSalesQuotationPageResponse>.Fail(
                    "The quotation validity filter is not recognised."));
            }

            return await RunAsync(userId.Value, "quotations", async () =>
            {
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var (currentPage, size) = NormalizePage(page, pageSize);
                var term = NormalizeSearch(search);
                var currencySymbol = await GetCurrencySymbolAsync(cancellationToken);

                var query = _db.SalesQuotations.AsNoTracking().AsQueryable();
                if (term is not null)
                {
                    var lowered = term.ToLower();
                    query = query.Where(item =>
                        item.QuotationNumber.ToLower().Contains(lowered)
                        || (item.Subject != null && item.Subject.ToLower().Contains(lowered))
                        || (item.CustomerReference != null && item.CustomerReference.ToLower().Contains(lowered))
                        || (item.Customer != null && (
                            item.Customer.CustomerCode.ToLower().Contains(lowered)
                            || (item.Customer.FirstName + " " + item.Customer.LastName).ToLower().Contains(lowered)
                            || item.Customer.PrimaryPhone.Contains(lowered)))
                        || (item.Customer == null && item.Opportunity != null
                            && item.Opportunity.Lead.CustomerName.ToLower().Contains(lowered))
                        || (item.Opportunity != null && item.Opportunity.OpportunityNumber.ToLower().Contains(lowered))
                        || (item.Opportunity != null && item.Opportunity.Name.ToLower().Contains(lowered)));
                }

                if (statusFilter.HasValue)
                {
                    var selected = statusFilter.Value;
                    if (selected == SalesQuotationStatus.Expired)
                    {
                        query = query.Where(item => item.Status == SalesQuotationStatus.Expired
                            || ((item.Status == SalesQuotationStatus.SubmittedForApproval
                                    || item.Status == SalesQuotationStatus.Approved)
                                && item.ValidUntil < today));
                    }
                    else
                    {
                        query = query.Where(item => item.Status == selected);
                    }
                }

                query = validityFilter switch
                {
                    "valid" => query.Where(item => item.ValidUntil >= today
                        && item.Status != SalesQuotationStatus.AcceptedByCustomer
                        && item.Status != SalesQuotationStatus.ConvertedToSalesOrder
                        && item.Status != SalesQuotationStatus.Rejected
                        && item.Status != SalesQuotationStatus.Cancelled),
                    "expiring" => query.Where(item => item.ValidUntil >= today
                        && item.ValidUntil <= today.AddDays(2)
                        && (item.Status == SalesQuotationStatus.SubmittedForApproval
                            || item.Status == SalesQuotationStatus.Approved)),
                    "expired" => query.Where(item => item.Status == SalesQuotationStatus.Expired
                        || ((item.Status == SalesQuotationStatus.SubmittedForApproval
                                || item.Status == SalesQuotationStatus.Approved)
                            && item.ValidUntil < today)),
                    "ready" => query.Where(item => item.Status == SalesQuotationStatus.AcceptedByCustomer
                        && !item.SalesOrderCreated),
                    _ => query
                };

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
                        item.QuotationNumber,
                        item.Subject,
                        CustomerName = item.Customer != null
                            ? item.Customer.FirstName + " " + item.Customer.LastName
                            : (item.Opportunity != null ? item.Opportunity.Lead.CustomerName : string.Empty),
                        CustomerCode = item.Customer != null ? item.Customer.CustomerCode : null,
                        OrganizationName = item.Customer != null
                            ? item.Customer.OrganizationName
                            : (item.Opportunity != null ? item.Opportunity.Lead.OrganizationName : null),
                        item.QuotationDate,
                        item.ValidUntil,
                        item.Status,
                        item.GrandTotal,
                        item.CurrencySymbol,
                        OpportunityNumber = item.Opportunity != null ? item.Opportunity.OpportunityNumber : null,
                        Owner = item.AssignedToUser == null
                            ? null
                            : item.AssignedToUser.FirstName + " " + item.AssignedToUser.LastName,
                        item.SalesOrderCreated
                    })
                    .ToListAsync(cancellationToken);

                var all = _db.SalesQuotations.AsNoTracking();
                var summary = new MobileSalesQuotationSummary
                {
                    DraftCount = await all.CountAsync(item => item.Status == SalesQuotationStatus.Draft, cancellationToken),
                    AwaitingReviewCount = await all.CountAsync(item => item.Status == SalesQuotationStatus.SubmittedForApproval, cancellationToken),
                    ApprovedCount = await all.CountAsync(item => item.Status == SalesQuotationStatus.Approved, cancellationToken),
                    AcceptedCount = await all.CountAsync(item => QuotationAcceptedStatuses.Contains(item.Status), cancellationToken),
                    ExpiredCount = await all.CountAsync(item => item.Status == SalesQuotationStatus.Expired
                        || ((item.Status == SalesQuotationStatus.SubmittedForApproval
                                || item.Status == SalesQuotationStatus.Approved)
                            && item.ValidUntil < today), cancellationToken),
                    TotalQuotedValue = await all.SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0,
                    AcceptedValue = await all
                        .Where(item => QuotationAcceptedStatuses.Contains(item.Status))
                        .SumAsync(item => (decimal?)item.GrandTotal, cancellationToken) ?? 0
                };

                var response = new MobileSalesQuotationPageResponse
                {
                    Page = currentPage,
                    PageSize = size,
                    TotalRecords = totalRecords,
                    TotalPages = totalPages,
                    CurrencySymbol = currencySymbol,
                    Summary = summary,
                    Items = rows.Select(item =>
                    {
                        var remaining = item.ValidUntil.DayNumber - today.DayNumber;
                        return new MobileSalesQuotationListItem
                        {
                            Id = item.Id,
                            QuotationNumber = item.QuotationNumber,
                            Subject = item.Subject,
                            CustomerName = item.CustomerName,
                            CustomerCode = item.CustomerCode,
                            OrganizationName = item.OrganizationName,
                            QuotationDate = item.QuotationDate.ToString("yyyy-MM-dd"),
                            ValidUntil = item.ValidUntil.ToString("yyyy-MM-dd"),
                            Status = QuotationStatusLabel(item.Status, item.ValidUntil, today),
                            GrandTotal = item.GrandTotal,
                            CurrencySymbol = item.CurrencySymbol,
                            OpportunityNumber = item.OpportunityNumber,
                            Owner = item.Owner,
                            SalesOrderCreated = item.SalesOrderCreated,
                            RemainingValidityDays = remaining,
                            IsExpiringSoon = (remaining is >= 0 and <= 2)
                                && (item.Status is SalesQuotationStatus.SubmittedForApproval or SalesQuotationStatus.Approved)
                        };
                    }).ToList()
                };

                return Ok(MobileApiResponse<MobileSalesQuotationPageResponse>.Ok("Quotations loaded.", response));
            });
        }

        [HttpGet("quotations/{id:int}")]
        public async Task<IActionResult> GetQuotation(int id, CancellationToken cancellationToken)
        {
            var userId = await ResolveActiveUserIdAsync(cancellationToken);
            if (userId is null)
            {
                return SessionExpired<MobileSalesQuotationDetailResponse>();
            }

            return await RunAsync(userId.Value, "quotation detail", async () =>
            {
                var today = DateOnly.FromDateTime(DateTime.UtcNow);
                var quotation = await _db.SalesQuotations.AsNoTracking()
                    .Include(item => item.Customer)
                    .Include(item => item.Opportunity).ThenInclude(item => item.Lead)
                    .Include(item => item.AssignedToUser)
                    .Include(item => item.Items)
                    .FirstOrDefaultAsync(item => item.Id == id, cancellationToken);

                if (quotation is null)
                {
                    return NotFound(MobileApiResponse<MobileSalesQuotationDetailResponse>.Fail(
                        "That quotation could not be found."));
                }

                string? salesOrderNumber = null;
                if (quotation.SalesOrderId.HasValue)
                {
                    salesOrderNumber = await _db.SalesOrders.AsNoTracking()
                        .Where(item => item.Id == quotation.SalesOrderId.Value)
                        .Select(item => item.SalesOrderNumber)
                        .FirstOrDefaultAsync(cancellationToken);
                }

                var location = quotation.Opportunity;
                var response = new MobileSalesQuotationDetailResponse
                {
                    Id = quotation.Id,
                    QuotationNumber = quotation.QuotationNumber,
                    Subject = quotation.Subject,
                    Status = QuotationStatusLabel(quotation.Status, quotation.ValidUntil, today),
                    QuotationDate = quotation.QuotationDate.ToString("yyyy-MM-dd"),
                    ValidUntil = quotation.ValidUntil.ToString("yyyy-MM-dd"),
                    RemainingValidityDays = quotation.ValidUntil.DayNumber - today.DayNumber,
                    Customer = CustomerRef(quotation.Customer) ?? (location is null ? null : new MobileSalesCustomerRef
                    {
                        Id = 0,
                        Name = location.Lead.CustomerName,
                        OrganizationName = location.Lead.OrganizationName,
                        Email = location.Lead.Email,
                        Phone = location.Lead.Phone
                    }),
                    Opportunity = location is null
                        ? null
                        : new MobileSalesOpportunityRef
                        {
                            Id = location.Id,
                            Number = location.OpportunityNumber,
                            Name = location.Name,
                            Stage = location.Stage.GetDisplayName()
                        },
                    Owner = quotation.AssignedToUser is null
                        ? null
                        : $"{quotation.AssignedToUser.FirstName} {quotation.AssignedToUser.LastName}".Trim(),
                    Currency = quotation.Currency,
                    CurrencySymbol = quotation.CurrencySymbol,
                    Subtotal = quotation.Subtotal,
                    LineDiscountTotal = quotation.LineDiscountTotal,
                    ManualDiscountAmount = quotation.ManualDiscountAmount,
                    DiscountTotal = quotation.DiscountTotal,
                    TaxTotal = quotation.TaxTotal,
                    GrandTotal = quotation.GrandTotal,
                    Introduction = quotation.Introduction,
                    TermsAndConditions = quotation.TermsAndConditions,
                    CustomerNotes = quotation.CustomerNotes,
                    InternalNotes = quotation.InternalNotes,
                    CustomerReference = quotation.CustomerReference,
                    SalesOrderCreated = quotation.SalesOrderCreated,
                    SalesOrderId = quotation.SalesOrderId,
                    SalesOrderNumber = salesOrderNumber,
                    RevisionNumber = quotation.RevisionNumber,
                    SentAtUtc = quotation.SentAt,
                    ViewedAtUtc = quotation.ViewedAt,
                    AcceptedAtUtc = quotation.AcceptedAt,
                    RejectedAtUtc = quotation.RejectedAt,
                    CancelledAtUtc = quotation.CancelledAt,
                    RejectionReason = quotation.RejectionReason,
                    CancellationReason = quotation.CancellationReason,
                    CreatedAtUtc = quotation.CreatedAt,
                    Items = quotation.Items
                        .OrderBy(item => item.DisplayOrder)
                        .Select(item => MapLine(
                            item.LineNumber, item.ItemType, item.Description, item.Quantity,
                            item.UnitOfMeasure, item.UnitPrice, item.DiscountPercentage,
                            item.DiscountAmount, item.TaxPercentage, item.TaxAmount,
                            item.LineSubtotal, item.LineTotal))
                        .ToList()
                };

                return Ok(MobileApiResponse<MobileSalesQuotationDetailResponse>.Ok("Quotation loaded.", response));
            });
        }
    }
}
