import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesOrder } from '../../services/sales';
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
  salesOrderStatusTone,
  useCrmData,
} from './ui';

export function SalesOrderDetailScreen({ id, navigate, back, backLabel }: SalesDetailProps) {
  const { state, retry } = useCrmData(
    () => fetchSalesOrder(id),
    [id],
    'That sales order could not be loaded. Please try again.',
  );

  if (state.status === 'loading') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Order" onBack={back} title="Sales Order" />
        <CrmLoading label="Loading sales order…" />
      </CrmScroll>
    );
  }

  if (state.status === 'error') {
    return (
      <CrmScroll>
        <CrmPageHero backLabel={backLabel} eyebrow="Sales · Order" onBack={back} title="Sales Order" />
        <CrmErrorCard message={state.message} onRetry={retry} />
      </CrmScroll>
    );
  }

  const order = state.data;
  const customer = order.customer;
  const opportunity = order.opportunity;
  const hasCustomer =
    customer !== null &&
    (customer.code !== null ||
      customer.organizationName !== null ||
      customer.email !== null ||
      customer.phone !== null);
  const hasLinked = order.quotationId !== null || order.invoiceId !== null;

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel={backLabel}
        description={order.subject ?? undefined}
        eyebrow="Sales · Order"
        meta={
          <>
            <StatusBadge label={order.status} tone={salesOrderStatusTone(order.status)} />
            <StatusBadge label={order.sourceType} tone="neutral" />
            <StatusBadge
              label={order.invoiceCreated ? 'Invoiced' : 'Not invoiced'}
              tone={order.invoiceCreated ? 'success' : 'neutral'}
            />
          </>
        }
        onBack={back}
        title={order.salesOrderNumber}
      />

      <CrmSection title="Value">
        <CrmMetricGrid
          items={[
            { label: 'Grand total', value: formatMoneyFull(order.currencySymbol, order.grandTotal) },
            { label: 'Subtotal', value: formatMoneyFull(order.currencySymbol, order.subtotal) },
            { label: 'Discount', value: formatMoneyFull(order.currencySymbol, order.discountTotal) },
            { label: 'Tax', value: formatMoneyFull(order.currencySymbol, order.taxTotal) },
          ]}
        />
      </CrmSection>

      <CrmSection title="Customer">
        <CrmInfoRow first label="Name" value={customer?.name ?? null} />
        <CrmInfoRow label="Code" value={customer?.code ?? null} />
        <CrmInfoRow label="Organisation" value={customer?.organizationName ?? null} />
        <CrmInfoRow label="Email" value={customer?.email ?? null} />
        <CrmInfoRow label="Phone" value={customer?.phone ?? null} />
        {hasCustomer ? null : <CrmEmpty>No customer contact details are stored on this order.</CrmEmpty>}
      </CrmSection>

      <CrmSection title="Dates & ownership">
        <CrmInfoRow first label="Order date" value={formatDateOnly(order.orderDate)} />
        <CrmInfoRow label="Service start" value={formatDateOnly(order.serviceStartDate)} />
        <CrmInfoRow label="Service end" value={formatDateOnly(order.serviceEndDate)} />
        <CrmInfoRow label="Owner" value={order.owner ?? null} />
        <CrmInfoRow label="Customer PO" value={order.customerPurchaseOrderNumber ?? null} />
        <CrmInfoRow label="Customer reference" value={order.customerReference ?? null} />
        {opportunity ? (
          <CrmInfoRow
            label="Opportunity"
            value={`${opportunity.number} · ${opportunity.name} · ${opportunity.stage}`}
          />
        ) : null}
      </CrmSection>

      {hasLinked ? (
        <CrmSection title="Linked documents">
          {order.quotationId ? (
            <CrmLinkButton
              detail={order.quotationNumber ?? 'Source quotation'}
              icon="document-text-outline"
              label="Quotation"
              onPress={() => navigate({ name: 'quotation', id: order.quotationId! })}
            />
          ) : null}
          {order.invoiceId ? (
            <CrmLinkButton
              detail={order.invoiceNumber ?? 'Invoice raised from this order'}
              icon="receipt-outline"
              label="Invoice"
              onPress={() => navigate({ name: 'invoice', id: order.invoiceId! })}
            />
          ) : null}
        </CrmSection>
      ) : null}

      <CrmSection
        caption={`${order.items.length} line${order.items.length === 1 ? '' : 's'}`}
        title="Line items"
      >
        <SalesLineItems currencySymbol={order.currencySymbol} items={order.items} />
      </CrmSection>

      <CrmSection title="Notes & terms">
        <CrmNote label="Customer notes" text={order.customerNotes} />
        <CrmNote label="Internal notes" text={order.internalNotes} />
        <CrmNote label="Terms & conditions" text={order.termsAndConditions} />
        <CrmNote label="Cancellation reason" text={order.cancellationReason} />
      </CrmSection>

      <CrmSection title="Timeline">
        <CrmInfoRow first label="Created" value={formatDateTime(order.createdAtUtc)} />
        <CrmInfoRow label="Confirmed" value={formatDateTime(order.confirmedAtUtc)} />
        <CrmInfoRow label="Fulfilled" value={formatDateTime(order.fulfilledAtUtc)} />
        <CrmInfoRow label="Cancelled" value={formatDateTime(order.cancelledAtUtc)} />
      </CrmSection>
    </CrmScroll>
  );
}
