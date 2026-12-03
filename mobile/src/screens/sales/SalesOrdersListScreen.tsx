import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesOrders } from '../../services/sales';
import { colors, fonts } from '../../theme';
import type { SalesListProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmFilterChips,
  CrmLoading,
  CrmMetricGrid,
  CrmNavRow,
  CrmPageHero,
  CrmPager,
  CrmScroll,
  CrmSearchField,
  CrmSection,
  formatDateOnly,
  formatMoneyFull,
  salesOrderStatusTone,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from './ui';

const STATUS_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All' },
  { key: 'Draft', label: 'Draft' },
  { key: 'SubmittedForApproval', label: 'In Review' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Confirmed', label: 'Confirmed' },
  { key: 'InProgress', label: 'In Progress' },
  { key: 'Fulfilled', label: 'Fulfilled' },
  { key: 'ReadyForInvoice', label: 'Ready to Invoice' },
  { key: 'Closed', label: 'Closed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

const INVOICE_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'Any invoice state' },
  { key: 'ready', label: 'Ready to invoice' },
  { key: 'not-created', label: 'Not invoiced' },
  { key: 'created', label: 'Invoiced' },
];

export function SalesOrdersListScreen({ navigate, back }: SalesListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [invoiceState, setInvoiceState] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status, invoiceState]);

  const { state, retry } = useCrmData(
    () =>
      fetchSalesOrders({
        search: term || undefined,
        status: status || undefined,
        invoiceState: invoiceState || undefined,
        page,
        pageSize: 10,
      }),
    [term, status, invoiceState, page],
    'Sales orders could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="Sales"
        description="Confirmed work, fulfilment progress and orders ready to become invoices."
        eyebrow="Sales · Orders"
        icon="bag-check-outline"
        onBack={back}
        title="Sales Orders"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search number, quotation, customer or opportunity"
        value={search}
      />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />
      <CrmFilterChips onChange={setInvoiceState} options={INVOICE_FILTERS} value={invoiceState} />

      {state.status === 'loading' ? <CrmLoading label="Loading sales orders…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <>
          <CrmSection caption="Across every active sales order" title="Order book">
            <CrmMetricGrid
              items={[
                { label: 'Draft', value: `${state.data.summary.draftCount}` },
                { label: 'In progress', value: `${state.data.summary.inProgressCount}` },
                { label: 'Ready to invoice', value: `${state.data.summary.readyForInvoiceCount}` },
                {
                  label: 'Order value',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.totalOrderValue),
                },
              ]}
            />
          </CrmSection>

          <CrmSection
            caption="Newest orders first"
            right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
            title="Order directory"
          >
            {state.data.items.length === 0 ? (
              <CrmEmpty>
                No sales orders match this search. Try another term or clear the filters.
              </CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.items.map((item, index) => (
                  <CrmNavRow
                    key={item.id}
                    detail={`${item.salesOrderNumber} · ${formatDateOnly(item.orderDate)}${
                      item.serviceStartDate ? ` · service from ${formatDateOnly(item.serviceStartDate)}` : ''
                    }`}
                    extra={
                      item.quotationNumber
                        ? `From ${item.quotationNumber}`
                        : `${item.sourceType} order · ${item.customerCode ?? item.owner ?? ''}`
                    }
                    icon="bag-check-outline"
                    last={index === state.data.items.length - 1}
                    onPress={() => navigate({ name: 'order', id: item.id })}
                    right={
                      <View style={styles.rightColumn}>
                        <StatusBadge label={item.status} tone={salesOrderStatusTone(item.status)} />
                        <Text style={styles.amount}>
                          {formatMoneyFull(item.currencySymbol, item.grandTotal)}
                        </Text>
                      </View>
                    }
                    title={item.customerName}
                  />
                ))}
              </View>
            )}

            <CrmPager
              onNext={() => setPage((value) => Math.min(value + 1, state.data.totalPages))}
              onPrevious={() => setPage((value) => Math.max(1, value - 1))}
              page={state.data.page}
              totalPages={state.data.totalPages}
              totalRecords={state.data.totalRecords}
            />
          </CrmSection>
        </>
      ) : null}
    </CrmScroll>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: 4,
  },
  rightColumn: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyBold,
    fontSize: 10.5,
  },
});
