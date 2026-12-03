namespace GameHub.Models.Api
{
    // Response shapes for api/mobile/sales. These are read-only projections of the sales
    // entities tailored to the mobile app: overview metrics, paged list items for each
    // document type, their detail payloads and the shared line/customer references.
    public sealed class MobileSalesOverviewResponse
    {
        public string CurrencySymbol { get; set; } = "Rs";
        public DateTime GeneratedAtUtc { get; set; }
        public MobileSalesMetrics Metrics { get; set; } = new();
        public List<MobileSalesRecentDocument> RecentQuotations { get; set; } = new();
        public List<MobileSalesRecentDocument> RecentOrders { get; set; } = new();
        public List<MobileSalesRecentDocument> RecentInvoices { get; set; } = new();
        public List<MobileSalesRecentDocument> RecentPayments { get; set; } = new();
    }

    public sealed class MobileSalesMetrics
    {
        public int OpenQuotations { get; set; }
        public int QuotationsExpiringSoon { get; set; }
        public decimal TotalQuotedValue { get; set; }
        public decimal AcceptedQuotationValue { get; set; }
        public int OpenSalesOrders { get; set; }
        public int OrdersReadyForInvoice { get; set; }
        public decimal TotalOrderValue { get; set; }
        public int UnpaidInvoices { get; set; }
        public int OverdueInvoices { get; set; }
        public decimal TotalInvoiced { get; set; }
        public decimal InvoiceOutstanding { get; set; }
        public decimal TotalReceived { get; set; }
    }

    public sealed class MobileSalesRecentDocument
    {
        public int Id { get; set; }
        public string Number { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public string Date { get; set; } = string.Empty;
    }

    public sealed class MobileSalesCustomerRef
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Code { get; set; }
        public string? OrganizationName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
    }

    public sealed class MobileSalesOpportunityRef
    {
        public int Id { get; set; }
        public string Number { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Stage { get; set; } = string.Empty;
    }

    public sealed class MobileSalesLineItem
    {
        public int LineNumber { get; set; }
        public string ItemType { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal Quantity { get; set; }
        public string UnitOfMeasure { get; set; } = "Unit";
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercentage { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxPercentage { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal LineSubtotal { get; set; }
        public decimal LineTotal { get; set; }
        public string? ServiceDate { get; set; }
        public string? StartTime { get; set; }
        public string? EndTime { get; set; }
    }

    // ---- Quotations ----

    public sealed class MobileSalesQuotationPageResponse
    {
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalRecords { get; set; }
        public int TotalPages { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public MobileSalesQuotationSummary Summary { get; set; } = new();
        public List<MobileSalesQuotationListItem> Items { get; set; } = new();
    }

    public sealed class MobileSalesQuotationSummary
    {
        public int DraftCount { get; set; }
        public int AwaitingReviewCount { get; set; }
        public int ApprovedCount { get; set; }
        public int AcceptedCount { get; set; }
        public int ExpiredCount { get; set; }
        public decimal TotalQuotedValue { get; set; }
        public decimal AcceptedValue { get; set; }
    }

    public sealed class MobileSalesQuotationListItem
    {
        public int Id { get; set; }
        public string QuotationNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? CustomerCode { get; set; }
        public string? OrganizationName { get; set; }
        public string QuotationDate { get; set; } = string.Empty;
        public string ValidUntil { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public decimal GrandTotal { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public string? OpportunityNumber { get; set; }
        public string? Owner { get; set; }
        public bool SalesOrderCreated { get; set; }
        public int RemainingValidityDays { get; set; }
        public bool IsExpiringSoon { get; set; }
    }

    public sealed class MobileSalesQuotationDetailResponse
    {
        public int Id { get; set; }
        public string QuotationNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string Status { get; set; } = string.Empty;
        public string QuotationDate { get; set; } = string.Empty;
        public string ValidUntil { get; set; } = string.Empty;
        public int RemainingValidityDays { get; set; }
        public MobileSalesCustomerRef? Customer { get; set; }
        public MobileSalesOpportunityRef? Opportunity { get; set; }
        public string? Owner { get; set; }
        public string Currency { get; set; } = "PKR";
        public string CurrencySymbol { get; set; } = "Rs";
        public decimal Subtotal { get; set; }
        public decimal LineDiscountTotal { get; set; }
        public decimal ManualDiscountAmount { get; set; }
        public decimal DiscountTotal { get; set; }
        public decimal TaxTotal { get; set; }
        public decimal GrandTotal { get; set; }
        public string? Introduction { get; set; }
        public string? TermsAndConditions { get; set; }
        public string? CustomerNotes { get; set; }
        public string? InternalNotes { get; set; }
        public string? CustomerReference { get; set; }
        public bool SalesOrderCreated { get; set; }
        public int? SalesOrderId { get; set; }
        public string? SalesOrderNumber { get; set; }
        public int RevisionNumber { get; set; }
        public DateTime? SentAtUtc { get; set; }
        public DateTime? ViewedAtUtc { get; set; }
        public DateTime? AcceptedAtUtc { get; set; }
        public DateTime? RejectedAtUtc { get; set; }
        public DateTime? CancelledAtUtc { get; set; }
        public string? RejectionReason { get; set; }
        public string? CancellationReason { get; set; }
        public DateTime CreatedAtUtc { get; set; }
        public List<MobileSalesLineItem> Items { get; set; } = new();
    }

    // ---- Sales orders ----

    public sealed class MobileSalesOrderPageResponse
    {
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalRecords { get; set; }
        public int TotalPages { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public MobileSalesOrderSummary Summary { get; set; } = new();
        public List<MobileSalesOrderListItem> Items { get; set; } = new();
    }

    public sealed class MobileSalesOrderSummary
    {
        public int DraftCount { get; set; }
        public int InProgressCount { get; set; }
        public int ReadyForInvoiceCount { get; set; }
        public decimal TotalOrderValue { get; set; }
    }

    public sealed class MobileSalesOrderListItem
    {
        public int Id { get; set; }
        public string SalesOrderNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? CustomerCode { get; set; }
        public string? OrganizationName { get; set; }
        public string OrderDate { get; set; } = string.Empty;
        public string? ServiceStartDate { get; set; }
        public string? ServiceEndDate { get; set; }
        public string Status { get; set; } = string.Empty;
        public decimal GrandTotal { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public bool InvoiceCreated { get; set; }
        public string? QuotationNumber { get; set; }
        public string? OpportunityNumber { get; set; }
        public string SourceType { get; set; } = "Direct";
        public string? Owner { get; set; }
    }

    public sealed class MobileSalesOrderDetailResponse
    {
        public int Id { get; set; }
        public string SalesOrderNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string Status { get; set; } = string.Empty;
        public string OrderDate { get; set; } = string.Empty;
        public string? ServiceStartDate { get; set; }
        public string? ServiceEndDate { get; set; }
        public MobileSalesCustomerRef? Customer { get; set; }
        public int? QuotationId { get; set; }
        public string? QuotationNumber { get; set; }
        public MobileSalesOpportunityRef? Opportunity { get; set; }
        public int? InvoiceId { get; set; }
        public string? InvoiceNumber { get; set; }
        public bool InvoiceCreated { get; set; }
        public string SourceType { get; set; } = "Direct";
        public string? Owner { get; set; }
        public string Currency { get; set; } = "PKR";
        public string CurrencySymbol { get; set; } = "Rs";
        public decimal Subtotal { get; set; }
        public decimal DiscountTotal { get; set; }
        public decimal TaxTotal { get; set; }
        public decimal GrandTotal { get; set; }
        public string? CustomerPurchaseOrderNumber { get; set; }
        public string? CustomerReference { get; set; }
        public string? TermsAndConditions { get; set; }
        public string? CustomerNotes { get; set; }
        public string? InternalNotes { get; set; }
        public string? CancellationReason { get; set; }
        public int RevisionNumber { get; set; }
        public DateTime? ConfirmedAtUtc { get; set; }
        public DateTime? FulfilledAtUtc { get; set; }
        public DateTime? CancelledAtUtc { get; set; }
        public DateTime CreatedAtUtc { get; set; }
        public List<MobileSalesLineItem> Items { get; set; } = new();
    }

    // ---- Invoices ----

    public sealed class MobileSalesInvoicePageResponse
    {
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalRecords { get; set; }
        public int TotalPages { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public MobileSalesInvoiceSummary Summary { get; set; } = new();
        public List<MobileSalesInvoiceListItem> Items { get; set; } = new();
    }

    public sealed class MobileSalesInvoiceSummary
    {
        public int DraftCount { get; set; }
        public int OutstandingInvoiceCount { get; set; }
        public int OverdueCount { get; set; }
        public decimal TotalInvoiced { get; set; }
        public decimal OutstandingAmount { get; set; }
        public decimal TotalPaid { get; set; }
    }

    public sealed class MobileSalesInvoiceListItem
    {
        public int Id { get; set; }
        public string InvoiceNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string SourceType { get; set; } = string.Empty;
        public string? SalesOrderNumber { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? CustomerCode { get; set; }
        public string InvoiceDate { get; set; } = string.Empty;
        public string DueDate { get; set; } = string.Empty;
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal OutstandingAmount { get; set; }
        public string Status { get; set; } = string.Empty;
        public string CurrencySymbol { get; set; } = "Rs";
    }

    public sealed class MobileSalesInvoiceDetailResponse
    {
        public int Id { get; set; }
        public string InvoiceNumber { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string Status { get; set; } = string.Empty;
        public string SourceType { get; set; } = string.Empty;
        public string InvoiceDate { get; set; } = string.Empty;
        public string DueDate { get; set; } = string.Empty;
        public MobileSalesCustomerRef? Customer { get; set; }
        public int? SalesOrderId { get; set; }
        public string? SalesOrderNumber { get; set; }
        public int? SalesQuotationId { get; set; }
        public string? SalesQuotationNumber { get; set; }
        public MobileSalesOpportunityRef? Opportunity { get; set; }
        public string? Owner { get; set; }
        public string Currency { get; set; } = "PKR";
        public string CurrencySymbol { get; set; } = "Rs";
        public decimal Subtotal { get; set; }
        public decimal DiscountTotal { get; set; }
        public decimal TaxTotal { get; set; }
        public decimal AdjustmentAmount { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal OutstandingAmount { get; set; }
        public string? BillingAddress { get; set; }
        public string? PaymentTerms { get; set; }
        public string? CustomerPurchaseOrderNumber { get; set; }
        public string? CustomerReference { get; set; }
        public string? TermsAndConditions { get; set; }
        public string? CustomerNotes { get; set; }
        public string? InternalNotes { get; set; }
        public string? RejectionReason { get; set; }
        public string? CancellationReason { get; set; }
        public string? VoidReason { get; set; }
        public int RevisionNumber { get; set; }
        public DateTime? IssuedAtUtc { get; set; }
        public DateTime? VoidedAtUtc { get; set; }
        public DateTime CreatedAtUtc { get; set; }
        public List<MobileSalesLineItem> Items { get; set; } = new();
        public List<MobileSalesPaymentRef> Payments { get; set; } = new();
    }

    public sealed class MobileSalesPaymentRef
    {
        public int Id { get; set; }
        public string PaymentNumber { get; set; } = string.Empty;
        public string PaymentDate { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string? ReferenceNumber { get; set; }
    }

    // ---- Payments ----

    public sealed class MobileSalesPaymentPageResponse
    {
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalRecords { get; set; }
        public int TotalPages { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public MobileSalesPaymentSummary Summary { get; set; } = new();
        public List<MobileSalesPaymentListItem> Items { get; set; } = new();
    }

    public sealed class MobileSalesPaymentSummary
    {
        public int RecordedCount { get; set; }
        public int RefundedCount { get; set; }
        public decimal TotalReceived { get; set; }
    }

    public sealed class MobileSalesPaymentListItem
    {
        public int Id { get; set; }
        public string PaymentNumber { get; set; } = string.Empty;
        public string InvoiceNumber { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public string? CustomerCode { get; set; }
        public string PaymentDate { get; set; } = string.Empty;
        public string PaymentMethod { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
        public string Status { get; set; } = string.Empty;
        public string ReceivedBy { get; set; } = string.Empty;
    }

    public sealed class MobileSalesPaymentDetailResponse
    {
        public int Id { get; set; }
        public string PaymentNumber { get; set; } = string.Empty;
        public string PaymentDate { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "PKR";
        public string CurrencySymbol { get; set; } = "Rs";
        public string PaymentMethod { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string? ReferenceNumber { get; set; }
        public string? Notes { get; set; }
        public string ReceivedBy { get; set; } = string.Empty;
        public string CreatedBy { get; set; } = string.Empty;
        public DateTime CreatedAtUtc { get; set; }
        public MobileSalesInvoiceRef? Invoice { get; set; }
        public MobileSalesCustomerRef? Customer { get; set; }
        public List<MobileSalesAllocationItem> Allocations { get; set; } = new();
    }

    public sealed class MobileSalesInvoiceRef
    {
        public int Id { get; set; }
        public string InvoiceNumber { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal OutstandingAmount { get; set; }
        public string CurrencySymbol { get; set; } = "Rs";
    }

    public sealed class MobileSalesAllocationItem
    {
        public int InvoiceId { get; set; }
        public string InvoiceNumber { get; set; } = string.Empty;
        public decimal Amount { get; set; }
    }
}
