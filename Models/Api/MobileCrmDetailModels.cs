namespace GameHub.Models.Api
{
    // Detail and list payloads for the CRM endpoints under api/mobile/crm; each response
    // is a read-only projection of the lead, opportunity, customer, follow-up and inquiry
    // entities used by the mobile admin app.
    // ---------------------------------------------------------------------
    // Leads
    // ---------------------------------------------------------------------

    public sealed class MobileCrmLeadPageResponse
    {
        public int Page { get; init; } = 1;

        public int PageSize { get; init; } = 10;

        public int TotalRecords { get; init; }

        public int TotalPages { get; init; } = 1;

        public IReadOnlyList<MobileCrmLeadListItem> Items { get; init; } = Array.Empty<MobileCrmLeadListItem>();
    }

    public sealed class MobileCrmLeadListItem
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? Phone { get; init; }

        public string? OrganizationName { get; init; }

        public string Source { get; init; } = string.Empty;

        public string Status { get; init; } = string.Empty;

        public string Priority { get; init; } = string.Empty;

        public string? AssignedTo { get; init; }

        public DateTime? NextFollowUpAtUtc { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public int DaysOpen { get; init; }

        public bool IsWebsiteInquiry { get; init; }

        public bool IsConverted { get; init; }

        public int? ConvertedOpportunityId { get; init; }
    }

    public sealed class MobileCrmLeadDetailResponse
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? Phone { get; init; }

        public string? WhatsAppNumber { get; init; }

        public string? OrganizationName { get; init; }

        public string Source { get; init; } = string.Empty;

        public string ServiceInterest { get; init; } = string.Empty;

        public string? SportName { get; init; }

        public string? FacilityName { get; init; }

        public string? CourtName { get; init; }

        public string? MembershipPlanName { get; init; }

        public string? PreferredDate { get; init; }

        public string? PreferredStartTime { get; init; }

        public int? ExpectedPlayerCount { get; init; }

        public string? InquirySubject { get; init; }

        public string? InquiryDetails { get; init; }

        public string? AssignedTo { get; init; }

        public string Status { get; init; } = string.Empty;

        public string Priority { get; init; } = string.Empty;

        public DateTime? NextFollowUpAtUtc { get; init; }

        public DateTime? LastContactedAtUtc { get; init; }

        public string? QualificationNotes { get; init; }

        public string? DisqualificationReason { get; init; }

        public string? InternalNotes { get; init; }

        public string? Tags { get; init; }

        public bool IsConverted { get; init; }

        public int? ConvertedOpportunityId { get; init; }

        public DateTime? QualifiedAtUtc { get; init; }

        public DateTime? DisqualifiedAtUtc { get; init; }

        public DateTime? ConvertedAtUtc { get; init; }

        public bool IsWebsiteInquiry { get; init; }

        public string? PublicReferenceNumber { get; init; }

        public int? CustomerId { get; init; }

        public string? CustomerCode { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public int DaysOpen { get; init; }

        public IReadOnlyList<MobileCrmActivityItem> Activities { get; init; } = Array.Empty<MobileCrmActivityItem>();
    }

    public sealed class MobileCrmActivityItem
    {
        public int Id { get; init; }

        public string Type { get; init; } = string.Empty;

        public string Subject { get; init; } = string.Empty;

        public string? Description { get; init; }

        public DateTime ActivityDateUtc { get; init; }

        public DateTime? FollowUpDueAtUtc { get; init; }

        public bool IsCompleted { get; init; }

        public string CreatedBy { get; init; } = string.Empty;

        public DateTime CreatedAtUtc { get; init; }
    }

    // ---------------------------------------------------------------------
    // Opportunities
    // ---------------------------------------------------------------------

    public sealed class MobileCrmOpportunityPageResponse
    {
        public int Page { get; init; } = 1;

        public int PageSize { get; init; } = 10;

        public int TotalRecords { get; init; }

        public int TotalPages { get; init; } = 1;

        public string CurrencySymbol { get; init; } = "Rs";

        public MobileCrmOpportunitySummary Summary { get; init; } = new();

        public IReadOnlyList<MobileCrmPipelineStageItem> Pipeline { get; init; } = Array.Empty<MobileCrmPipelineStageItem>();

        public IReadOnlyList<MobileCrmOpportunityListItem> Items { get; init; } = Array.Empty<MobileCrmOpportunityListItem>();
    }

    public sealed class MobileCrmOpportunitySummary
    {
        public int OpenCount { get; init; }

        public decimal PipelineValue { get; init; }

        public decimal WeightedPipeline { get; init; }

        public int OverdueCount { get; init; }
    }

    public sealed class MobileCrmPipelineStageItem
    {
        public string Stage { get; init; } = string.Empty;

        public string Label { get; init; } = string.Empty;

        public int Count { get; init; }

        public decimal Value { get; init; }
    }

    public sealed class MobileCrmOpportunityListItem
    {
        public int Id { get; init; }

        public string OpportunityNumber { get; init; } = string.Empty;

        public string Name { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string Type { get; init; } = string.Empty;

        public string Stage { get; init; } = string.Empty;

        public decimal ExpectedValue { get; init; }

        public decimal WeightedValue { get; init; }

        public int ProbabilityPercentage { get; init; }

        public string ExpectedCloseDate { get; init; } = string.Empty;

        public bool IsOverdue { get; init; }

        public string? AssignedTo { get; init; }

        public DateTime? NextFollowUpAtUtc { get; init; }
    }

    public sealed class MobileCrmOpportunityDetailResponse
    {
        public int Id { get; init; }

        public string OpportunityNumber { get; init; } = string.Empty;

        public string Name { get; init; } = string.Empty;

        public string Type { get; init; } = string.Empty;

        public string Stage { get; init; } = string.Empty;

        public string CurrencySymbol { get; init; } = "Rs";

        public decimal ExpectedValue { get; init; }

        public decimal WeightedValue { get; init; }

        public int ProbabilityPercentage { get; init; }

        public string ExpectedCloseDate { get; init; } = string.Empty;

        public string? ActualCloseDate { get; init; }

        public bool IsOverdue { get; init; }

        public string? CustomerRequirement { get; init; }

        public string? ProposedSolution { get; init; }

        public string? CompetitorInformation { get; init; }

        public string? LossReason { get; init; }

        public string? Tags { get; init; }

        public bool QuotationCreated { get; init; }

        public bool IsActive { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public DateTime? UpdatedAtUtc { get; init; }

        public DateTime? WonAtUtc { get; init; }

        public DateTime? LostAtUtc { get; init; }

        public DateTime? NextFollowUpAtUtc { get; init; }

        public string? AssignedTo { get; init; }

        public string? SportName { get; init; }

        public string? FacilityName { get; init; }

        public string? CourtName { get; init; }

        public string? MembershipPlanName { get; init; }

        public MobileCrmLeadSummary Lead { get; init; } = new();

        public MobileCrmCustomerSummary? Customer { get; init; }

        public IReadOnlyList<MobileCrmActivityItem> Activities { get; init; } = Array.Empty<MobileCrmActivityItem>();
    }

    public sealed class MobileCrmLeadSummary
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? Phone { get; init; }

        public string Status { get; init; } = string.Empty;
    }

    public sealed class MobileCrmCustomerSummary
    {
        public int Id { get; init; }

        public string CustomerCode { get; init; } = string.Empty;

        public string FullName { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? Phone { get; init; }
    }

    // ---------------------------------------------------------------------
    // Follow-ups
    // ---------------------------------------------------------------------

    public sealed class MobileCrmFollowUpGroupsResponse
    {
        public int OverdueCount { get; init; }

        public int DueTodayCount { get; init; }

        public int UpcomingCount { get; init; }

        public IReadOnlyList<MobileCrmFollowUpListItem> Overdue { get; init; } = Array.Empty<MobileCrmFollowUpListItem>();

        public IReadOnlyList<MobileCrmFollowUpListItem> DueToday { get; init; } = Array.Empty<MobileCrmFollowUpListItem>();

        public IReadOnlyList<MobileCrmFollowUpListItem> Upcoming { get; init; } = Array.Empty<MobileCrmFollowUpListItem>();
    }

    public sealed class MobileCrmFollowUpListItem
    {
        public int ActivityId { get; init; }

        public string RecordType { get; init; } = "Lead";

        public int ParentId { get; init; }

        public string Number { get; init; } = string.Empty;

        public string Customer { get; init; } = string.Empty;

        public string Subject { get; init; } = string.Empty;

        public string ActivityType { get; init; } = string.Empty;

        public DateTime DueAtUtc { get; init; }

        public bool IsOverdue { get; init; }

        public string? Owner { get; init; }
    }

    public sealed class MobileCrmFollowUpDetailResponse
    {
        public int ActivityId { get; init; }

        public string RecordType { get; init; } = "Lead";

        public string ActivityType { get; init; } = string.Empty;

        public string Subject { get; init; } = string.Empty;

        public string? Description { get; init; }

        public DateTime ActivityDateUtc { get; init; }

        public DateTime? DueAtUtc { get; init; }

        public bool IsCompleted { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public DateTime? UpdatedAtUtc { get; init; }

        public string? Owner { get; init; }

        public string CreatedBy { get; init; } = string.Empty;

        public int ParentId { get; init; }

        public string ParentNumber { get; init; } = string.Empty;

        public string ParentCustomer { get; init; } = string.Empty;

        public string? ParentStatus { get; init; }

        public string? ParentStage { get; init; }

        public string? ParentAssignedTo { get; init; }

        public int LeadId { get; init; }

        public int? CustomerId { get; init; }
    }

    // ---------------------------------------------------------------------
    // Customers
    // ---------------------------------------------------------------------

    public sealed class MobileCrmCustomerPageResponse
    {
        public int Page { get; init; } = 1;

        public int PageSize { get; init; } = 10;

        public int TotalRecords { get; init; }

        public int TotalPages { get; init; } = 1;

        public string CurrencySymbol { get; init; } = "Rs";

        public IReadOnlyList<MobileCrmCustomerListItem> Items { get; init; } = Array.Empty<MobileCrmCustomerListItem>();
    }

    public sealed class MobileCrmCustomerListItem
    {
        public int Id { get; init; }

        public string CustomerCode { get; init; } = string.Empty;

        public string FullName { get; init; } = string.Empty;

        public string Initials { get; init; } = string.Empty;

        public string PrimaryPhone { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? City { get; init; }

        public string CustomerType { get; init; } = string.Empty;

        public bool IsMember { get; init; }

        public string MembershipStatus { get; init; } = string.Empty;

        public decimal OutstandingBalance { get; init; }

        public int LoyaltyPoints { get; init; }

        public bool IsBlacklisted { get; init; }

        public bool IsActive { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public DateTime? LastVisitAtUtc { get; init; }
    }

    public sealed class MobileCrmCustomerDetailResponse
    {
        public int Id { get; init; }

        public string CustomerCode { get; init; } = string.Empty;

        public string FullName { get; init; } = string.Empty;

        public string Initials { get; init; } = string.Empty;

        public string? PreferredName { get; init; }

        public string? ProfileImageUrl { get; init; }

        public string PrimaryPhone { get; init; } = string.Empty;

        public string? SecondaryPhone { get; init; }

        public string? WhatsAppNumber { get; init; }

        public string? Email { get; init; }

        public string Gender { get; init; } = string.Empty;

        public string? DateOfBirth { get; init; }

        public string? AddressLine1 { get; init; }

        public string? AddressLine2 { get; init; }

        public string? City { get; init; }

        public string? StateProvince { get; init; }

        public string? PostalCode { get; init; }

        public string Country { get; init; } = string.Empty;

        public string? OrganizationName { get; init; }

        public string? Occupation { get; init; }

        public string CustomerType { get; init; } = string.Empty;

        public string CustomerSource { get; init; } = string.Empty;

        public string PreferredContactMethod { get; init; } = string.Empty;

        public bool IsMember { get; init; }

        public string MembershipStatus { get; init; } = string.Empty;

        public string? MembershipNumber { get; init; }

        public string? MembershipStartDate { get; init; }

        public string? MembershipExpiryDate { get; init; }

        public int LoyaltyPoints { get; init; }

        public decimal OutstandingBalance { get; init; }

        public decimal? CreditLimit { get; init; }

        public string CurrencySymbol { get; init; } = "Rs";

        public bool IsBlacklisted { get; init; }

        public string? BlacklistReason { get; init; }

        public string? InternalNotes { get; init; }

        public string? CustomerTags { get; init; }

        public bool IsActive { get; init; }

        public bool HasOnlineAccount { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public DateTime? LastVisitAtUtc { get; init; }

        public MobileCrmCustomerMetrics Metrics { get; init; } = new();

        public IReadOnlyList<MobileCrmCustomerBookingItem> RecentBookings { get; init; } = Array.Empty<MobileCrmCustomerBookingItem>();

        public IReadOnlyList<MobileCrmRelatedOpportunityItem> Opportunities { get; init; } = Array.Empty<MobileCrmRelatedOpportunityItem>();

        public IReadOnlyList<MobileCrmRelatedLeadItem> Leads { get; init; } = Array.Empty<MobileCrmRelatedLeadItem>();
    }

    public sealed class MobileCrmCustomerMetrics
    {
        public int TotalBookings { get; init; }

        public int CompletedBookings { get; init; }

        public int CancelledBookings { get; init; }

        public int OpenLeads { get; init; }

        public int Opportunities { get; init; }

        public decimal PipelineValue { get; init; }

        public decimal TotalSpent { get; init; }
    }

    public sealed class MobileCrmCustomerBookingItem
    {
        public string BookingNumber { get; init; } = string.Empty;

        public string BookingDate { get; init; } = string.Empty;

        public string StartTime { get; init; } = string.Empty;

        public string EndTime { get; init; } = string.Empty;

        public string CourtName { get; init; } = string.Empty;

        public string SportName { get; init; } = string.Empty;

        public string Status { get; init; } = string.Empty;

        public decimal TotalAmount { get; init; }

        public decimal BalanceAmount { get; init; }
    }

    public sealed class MobileCrmRelatedOpportunityItem
    {
        public int Id { get; init; }

        public string OpportunityNumber { get; init; } = string.Empty;

        public string Name { get; init; } = string.Empty;

        public string Stage { get; init; } = string.Empty;

        public decimal ExpectedValue { get; init; }

        public string ExpectedCloseDate { get; init; } = string.Empty;

        public bool IsOverdue { get; init; }
    }

    public sealed class MobileCrmRelatedLeadItem
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string Status { get; init; } = string.Empty;

        public string Source { get; init; } = string.Empty;

        public DateTime CreatedAtUtc { get; init; }
    }

    // ---------------------------------------------------------------------
    // Website inquiries
    // ---------------------------------------------------------------------

    public sealed class MobileCrmInquiryPageResponse
    {
        public int Page { get; init; } = 1;

        public int PageSize { get; init; } = 10;

        public int TotalRecords { get; init; }

        public int TotalPages { get; init; } = 1;

        public IReadOnlyList<MobileCrmInquiryListItem> Items { get; init; } = Array.Empty<MobileCrmInquiryListItem>();
    }

    public sealed class MobileCrmInquiryListItem
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string? Email { get; init; }

        public string? Phone { get; init; }

        public string? InquirySubject { get; init; }

        public string Status { get; init; } = string.Empty;

        public string Priority { get; init; } = string.Empty;

        public string? PublicReferenceNumber { get; init; }

        public string? SubmittedBy { get; init; }

        public DateTime CreatedAtUtc { get; init; }

        public int DaysOpen { get; init; }
    }
}
