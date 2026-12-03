namespace GameHub.Models.Api
{
    /// <summary>
    /// Read-only CRM overview for the mobile admin app. Figures mirror the MVC CRM
    /// dashboard so the app and the web ERP always report the same numbers.
    /// </summary>
    public sealed class MobileCrmOverviewResponse
    {
        public string CurrencySymbol { get; init; } = "Rs";

        public DateTime GeneratedAtUtc { get; init; }

        public MobileCrmMetrics Metrics { get; init; } = new();

        public IReadOnlyList<MobileCrmLeadItem> RecentLeads { get; init; } = Array.Empty<MobileCrmLeadItem>();

        public IReadOnlyList<MobileCrmOpportunityItem> OpenOpportunities { get; init; } = Array.Empty<MobileCrmOpportunityItem>();

        public IReadOnlyList<MobileCrmFollowUpItem> FollowUps { get; init; } = Array.Empty<MobileCrmFollowUpItem>();
    }

    public sealed class MobileCrmMetrics
    {
        public int OpenLeads { get; init; }

        public int NewLeads { get; init; }

        public int QualifiedLeads { get; init; }

        public int ConvertedLeads { get; init; }

        public decimal ConversionRate { get; init; }

        public int NewWebsiteInquiries { get; init; }

        public int OpenOpportunities { get; init; }

        public decimal PipelineValue { get; init; }

        public decimal WeightedPipeline { get; init; }

        public int WonOpportunities { get; init; }

        public int OverdueOpportunities { get; init; }

        public int OverdueFollowUps { get; init; }

        public int FollowUpsDueToday { get; init; }

        public int ActiveCustomers { get; init; }
    }

    public sealed class MobileCrmLeadItem
    {
        public int Id { get; init; }

        public string LeadNumber { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string Status { get; init; } = string.Empty;

        public string Source { get; init; } = string.Empty;

        public int DaysOpen { get; init; }

        public DateTime CreatedAtUtc { get; init; }
    }

    public sealed class MobileCrmOpportunityItem
    {
        public int Id { get; init; }

        public string OpportunityNumber { get; init; } = string.Empty;

        public string Name { get; init; } = string.Empty;

        public string CustomerName { get; init; } = string.Empty;

        public string Stage { get; init; } = string.Empty;

        public decimal ExpectedValue { get; init; }

        public int ProbabilityPercentage { get; init; }

        /// <summary>ISO date (yyyy-MM-dd); the app formats it for display.</summary>
        public string ExpectedCloseDate { get; init; } = string.Empty;

        public bool IsOverdue { get; init; }
    }

    public sealed class MobileCrmFollowUpItem
    {
        public int ActivityId { get; init; }

        public int ParentId { get; init; }

        /// <summary>Lead or Opportunity; the app labels the parent record.</summary>
        public string RecordType { get; init; } = "Lead";

        public string Number { get; init; } = string.Empty;

        public string Customer { get; init; } = string.Empty;

        public string Subject { get; init; } = string.Empty;

        public DateTime DueAtUtc { get; init; }

        public bool IsOverdue { get; init; }
    }
}
