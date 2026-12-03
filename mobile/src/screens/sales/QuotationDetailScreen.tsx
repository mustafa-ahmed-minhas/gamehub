import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesQuotation } from '../../services/sales';
import type { SalesDetailProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmInfoRow,
  CrmLinkButton,
  CrmLoading,
  CrmMetricGrid,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  SalesLineItems,
  formatDateOnly,
  formatDateTime,
  formatMoneyFull,
  quotationStatusTone,
  useCrmData,
} from './ui';

export function QuotationDetailScreen({ id, navigate, back, backLabel }: SalesDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchSalesQuotation(id),
    [id],
    'That quotation could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Quotation" onBack={back} title="Quotation" />
        <CrmLoading label="Loading quotation…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Quotation" onBack={back} title="Quotation" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const quotation = state.data;
  const customer = quotation.customer;
  const opportunity = quotation.opportunity;
  const hasCustomer =
    customer !== null &&
    (customer.code !== null ||
      customer.organizationName !== null ||
      customer.email !== null ||
      customer.phone !== null);
  const validityCaption =
    quotation.remainingValidityDays < 0
      ? `Expired ${Math.abs(quotation.remainingValidityDays)} day(s) ago`
      : quotation.remainingValidityDays === 0
        ? 'Expires today'
        : `${quotation.remainingValidityDays} day(s) left`;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={quotation.subject ?? undefined}
        eyebrow="Sales · Quotation"
        meta={
          <>
            <StatusBadge label={quotation.status} tone={quotationStatusTone(quotation.status)} />
            <StatusBadge label={`Rev ${quotation.revisionNumber}`} tone="neutral" />
          </>
        }
        onBack={back}
        title={quotation.quotationNumber}
      />

      <CrmSection title="Value">
        <CrmMetricGrid
          items={[
            {
              label: 'Grand total',
              value: formatMoneyFull(quotation.currencySymbol, quotation.grandTotal),
            },
            {
              label: 'Subtotal',
              value: formatMoneyFull(quotation.currencySymbol, quotation.subtotal),
            },
            {
              label: 'Discount',
              value: formatMoneyFull(quotation.currencySymbol, quotation.discountTotal),
            },
            {
              label: 'Tax',
              value: formatMoneyFull(quotation.currencySymbol, quotation.taxTotal),
            },
          ]}
        />
      </CrmSection>

      <CrmSection title="Customer">
        <CrmInfoRow first label="Name" value={customer?.name ?? null} />
        <CrmInfoRow label="Code" value={customer?.code ?? null} />
        <CrmInfoRow label="Organisation" value={customer?.organizationName ?? null} />
        <CrmInfoRow label="Email" value={customer?.email ?? null} />
        <CrmInfoRow label="Phone" value={customer?.phone ?? null} />
        {hasCustomer ? null : <CrmEmpty>No customer contact details are stored on this quotation.</CrmEmpty>}
      </CrmSection>

      <CrmSection title="Dates & ownership">
        <CrmInfoRow first label="Quotation date" value={formatDateOnly(quotation.quotationDate)} />
        <CrmInfoRow
          label="Valid until"
          value={`${formatDateOnly(quotation.validUntil)} · ${validityCaption}`}
        />
        <CrmInfoRow label="Owner" value={quotation.owner ?? null} />
        <CrmInfoRow label="Customer reference" value={quotation.customerReference ?? null} />
        {opportunity ? (
          <CrmInfoRow
            label="Opportunity"
            value={`${opportunity.number} · ${opportunity.name} · ${opportunity.stage}`}
          />
        ) : null}
      </CrmSection>

      {quotation.salesOrderId ? (
        <CrmSection title="Linked documents">
          <CrmLinkButton
            detail={quotation.salesOrderNumber ?? 'Open the sales order created from this quotation'}
            icon="bag-check-outline"
            label="Sales order"
            onPress={() => navigate({ name: 'order', id: quotation.salesOrderId! })}
          />
        </CrmSection>
      ) : null}

      <CrmSection
        caption={`${quotation.items.length} line${quotation.items.length === 1 ? '' : 's'}`}
        title="Line items"
      >
        <SalesLineItems currencySymbol={quotation.currencySymbol} items={quotation.items} />
      </CrmSection>

      <CrmSection title="Notes & terms">
        <CrmNote label="Introduction" text={quotation.introduction} />
        <CrmNote label="Customer notes" text={quotation.customerNotes} />
        <CrmNote label="Internal notes" text={quotation.internalNotes} />
        <CrmNote label="Terms & conditions" text={quotation.termsAndConditions} />
        <CrmNote label="Rejection reason" text={quotation.rejectionReason} />
        <CrmNote label="Cancellation reason" text={quotation.cancellationReason} />
      </CrmSection>

      <CrmSection title="Timeline">
        <CrmInfoRow first label="Created" value={formatDateTime(quotation.createdAtUtc)} />
        <CrmInfoRow label="Sent" value={formatDateTime(quotation.sentAtUtc)} />
        <CrmInfoRow label="Viewed" value={formatDateTime(quotation.viewedAtUtc)} />
        <CrmInfoRow label="Accepted" value={formatDateTime(quotation.acceptedAtUtc)} />
        <CrmInfoRow label="Rejected" value={formatDateTime(quotation.rejectedAtUtc)} />
        <CrmInfoRow label="Cancelled" value={formatDateTime(quotation.cancelledAtUtc)} />
      </CrmSection>
    </CrmScroll>
  );
}
