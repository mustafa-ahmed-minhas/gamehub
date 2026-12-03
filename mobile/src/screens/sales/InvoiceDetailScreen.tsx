import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesInvoice } from '../../services/sales';
import type { SalesDetailProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmInfoRow,
  CrmLinkButton,
  CrmLoading,
  CrmMetricGrid,
  CrmNavRow,
  CrmNote,
  CrmPageHero,
  CrmScroll,
  CrmSection,
  SalesLineItems,
  formatDateOnly,
  formatDateTime,
  formatMoneyFull,
  invoiceStatusTone,
  paymentStatusTone,
  useCrmData,
} from './ui';

export function InvoiceDetailScreen({ id, navigate, back, backLabel }: SalesDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchSalesInvoice(id),
    [id],
    'That invoice could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Invoice" onBack={back} title="Invoice" />
        <CrmLoading label="Loading invoice…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Invoice" onBack={back} title="Invoice" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const invoice = state.data;
  const customer = invoice.customer;
  const opportunity = invoice.opportunity;
  const hasCustomer =
    customer !== null &&
    (customer.code !== null ||
      customer.organizationName !== null ||
      customer.email !== null ||
      customer.phone !== null);
  const hasLinked = invoice.salesOrderId !== null || invoice.salesQuotationId !== null;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={invoice.subject ?? undefined}
        eyebrow="Sales · Invoice"
        meta={
          <>
            <StatusBadge label={invoice.status} tone={invoiceStatusTone(invoice.status)} />
            <StatusBadge label={invoice.sourceType} tone="neutral" />
            <StatusBadge label={`Rev ${invoice.revisionNumber}`} tone="neutral" />
          </>
        }
        onBack={back}
        title={invoice.invoiceNumber}
      />

      <CrmSection title="Balance">
        <CrmMetricGrid
          items={[
            {
              label: 'Grand total',
              value: formatMoneyFull(invoice.currencySymbol, invoice.grandTotal),
            },
            { label: 'Paid', value: formatMoneyFull(invoice.currencySymbol, invoice.paidAmount) },
            {
              label: 'Balance due',
              value: formatMoneyFull(invoice.currencySymbol, invoice.outstandingAmount),
            },
            { label: 'Due date', value: formatDateOnly(invoice.dueDate) },
          ]}
        />
      </CrmSection>

      <CrmSection title="Customer">
        <CrmInfoRow first label="Name" value={customer?.name ?? null} />
        <CrmInfoRow label="Code" value={customer?.code ?? null} />
        <CrmInfoRow label="Organisation" value={customer?.organizationName ?? null} />
        <CrmInfoRow label="Email" value={customer?.email ?? null} />
        <CrmInfoRow label="Phone" value={customer?.phone ?? null} />
        {hasCustomer ? null : <CrmEmpty>No customer contact details are stored on this invoice.</CrmEmpty>}
      </CrmSection>

      <CrmSection title="Invoice details">
        <CrmInfoRow first label="Invoice date" value={formatDateOnly(invoice.invoiceDate)} />
        <CrmInfoRow label="Due date" value={formatDateOnly(invoice.dueDate)} />
        <CrmInfoRow label="Payment terms" value={invoice.paymentTerms ?? null} />
        <CrmInfoRow label="Owner" value={invoice.owner ?? null} />
        <CrmInfoRow label="Billing address" value={invoice.billingAddress ?? null} />
        <CrmInfoRow label="Customer PO" value={invoice.customerPurchaseOrderNumber ?? null} />
        <CrmInfoRow label="Customer reference" value={invoice.customerReference ?? null} />
        {opportunity ? (
          <CrmInfoRow
            label="Opportunity"
            value={`${opportunity.number} · ${opportunity.name} · ${opportunity.stage}`}
          />
        ) : null}
      </CrmSection>

      {hasLinked ? (
        <CrmSection title="Linked documents">
          {invoice.salesOrderId ? (
            <CrmLinkButton
              detail={invoice.salesOrderNumber ?? 'Source sales order'}
              icon="bag-check-outline"
              label="Sales order"
              onPress={() => navigate({ name: 'order', id: invoice.salesOrderId! })}
            />
          ) : null}
          {invoice.salesQuotationId ? (
            <CrmLinkButton
              detail={invoice.salesQuotationNumber ?? 'Source quotation'}
              icon="document-text-outline"
              label="Quotation"
              onPress={() => navigate({ name: 'quotation', id: invoice.salesQuotationId! })}
            />
          ) : null}
        </CrmSection>
      ) : null}

      <CrmSection
        caption={`${invoice.items.length} line${invoice.items.length === 1 ? '' : 's'}`}
        title="Line items"
      >
        <SalesLineItems currencySymbol={invoice.currencySymbol} items={invoice.items} />
      </CrmSection>

      <CrmSection
        caption="Receipts recorded against this invoice"
        right={<StatusBadge label={`${invoice.payments.length} payment(s)`} tone="neutral" />}
        title="Payments"
      >
        {invoice.payments.length === 0 ? (
          <CrmEmpty>No payments have been recorded against this invoice yet.</CrmEmpty>
        ) : (
          invoice.payments.map((payment, index) => (
            <CrmNavRow
              key={payment.id}
              detail={`${payment.paymentNumber} · ${formatDateOnly(payment.paymentDate)} · ${payment.paymentMethod}`}
              extra={payment.referenceNumber ?? undefined}
              icon="wallet-outline"
              last={index === invoice.payments.length - 1}
              onPress={() => navigate({ name: 'payment', id: payment.id })}
              right={
                <StatusBadge
                  label={`${formatMoneyFull(invoice.currencySymbol, payment.amount)} · ${payment.status}`}
                  tone={paymentStatusTone(payment.status)}
                />
              }
              title={payment.paymentNumber}
            />
          ))
        )}
      </CrmSection>

      <CrmSection title="Notes & terms">
        <CrmNote label="Customer notes" text={invoice.customerNotes} />
        <CrmNote label="Internal notes" text={invoice.internalNotes} />
        <CrmNote label="Terms & conditions" text={invoice.termsAndConditions} />
        <CrmNote label="Rejection reason" text={invoice.rejectionReason} />
        <CrmNote label="Cancellation reason" text={invoice.cancellationReason} />
        <CrmNote label="Void reason" text={invoice.voidReason} />
      </CrmSection>

      <CrmSection title="Timeline">
        <CrmInfoRow first label="Created" value={formatDateTime(invoice.createdAtUtc)} />
        <CrmInfoRow label="Issued" value={formatDateTime(invoice.issuedAtUtc)} />
        <CrmInfoRow label="Voided" value={formatDateTime(invoice.voidedAtUtc)} />
      </CrmSection>
    </CrmScroll>
  );
}
