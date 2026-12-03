import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesPayment } from '../../services/sales';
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
  formatDateOnly,
  formatDateTime,
  formatMoneyFull,
  paymentStatusTone,
  useCrmData,
} from './ui';

export function PaymentDetailScreen({ id, navigate, back, backLabel }: SalesDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchSalesPayment(id),
    [id],
    'That payment could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Payment" onBack={back} title="Payment" />
        <CrmLoading label="Loading payment…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Payment" onBack={back} title="Payment" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const payment = state.data;
  const invoice = payment.invoice;
  const customer = payment.customer;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        eyebrow="Sales · Payment"
        meta={
          <>
            <StatusBadge label={payment.status} tone={paymentStatusTone(payment.status)} />
            <StatusBadge label={payment.paymentMethod} tone="neutral" />
          </>
        }
        onBack={back}
        title={payment.paymentNumber}
      />

      <CrmSection title="Receipt">
        <CrmMetricGrid
          items={[
            {
              label: 'Amount received',
              value: formatMoneyFull(payment.currencySymbol, payment.amount),
            },
            { label: 'Payment date', value: formatDateOnly(payment.paymentDate) },
            { label: 'Method', value: payment.paymentMethod },
            { label: 'Invoice', value: invoice?.invoiceNumber ?? '—' },
          ]}
        />
      </CrmSection>

      {invoice ? (
        <CrmSection title="Applied to invoice">
          <CrmLinkButton
            detail={`${invoice.invoiceNumber} · balance ${formatMoneyFull(invoice.currencySymbol, invoice.outstandingAmount)} of ${formatMoneyFull(invoice.currencySymbol, invoice.grandTotal)}`}
            icon="receipt-outline"
            label={`Invoice ${invoice.invoiceNumber}`}
            onPress={() => navigate({ name: 'invoice', id: invoice.id })}
          />
          <CrmInfoRow label="Invoice status" value={invoice.status} />
          <CrmInfoRow label="Invoice paid" value={formatMoneyFull(invoice.currencySymbol, invoice.paidAmount)} />
          <CrmInfoRow
            label="Invoice balance"
            value={formatMoneyFull(invoice.currencySymbol, invoice.outstandingAmount)}
          />
        </CrmSection>
      ) : null}

      <CrmSection title="Customer & collector">
        <CrmInfoRow first label="Customer" value={customer?.name ?? null} />
        <CrmInfoRow label="Customer code" value={customer?.code ?? null} />
        <CrmInfoRow label="Organisation" value={customer?.organizationName ?? null} />
        <CrmInfoRow label="Received by" value={payment.receivedBy || null} />
        <CrmInfoRow label="Created by" value={payment.createdBy || null} />
        <CrmInfoRow label="Reference" value={payment.referenceNumber ?? null} />
        <CrmInfoRow label="Recorded at" value={formatDateTime(payment.createdAtUtc)} />
      </CrmSection>

      <CrmSection
        caption="How this receipt was allocated"
        title="Allocations"
      >
        {payment.allocations.length === 0 ? (
          <CrmEmpty>No allocations were recorded for this payment.</CrmEmpty>
        ) : (
          payment.allocations.map((allocation, index) => (
            <CrmNavRow
              key={`${allocation.invoiceId}-${index}`}
              detail={`Applied to ${allocation.invoiceNumber}`}
              icon="receipt-outline"
              last={index === payment.allocations.length - 1}
              onPress={() => navigate({ name: 'invoice', id: allocation.invoiceId })}
              right={<StatusBadge label={formatMoneyFull(payment.currencySymbol, allocation.amount)} tone="success" />}
              title={allocation.invoiceNumber}
            />
          ))
        )}
      </CrmSection>

      <CrmSection title="Notes">
        <CrmNote label="Payment notes" text={payment.notes} />
      </CrmSection>
    </CrmScroll>
  );
}
