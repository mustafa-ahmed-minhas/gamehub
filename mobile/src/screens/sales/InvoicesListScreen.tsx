import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesInvoices } from '../../services/sales';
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
  invoiceStatusTone,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from './ui';

const STATUS_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All' },
  { key: 'Draft', label: 'Draft' },
  { key: 'SubmittedForApproval', label: 'In Review' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Issued', label: 'Issued' },
  { key: 'PartiallyPaid', label: 'Partially Paid' },
  { key: 'Paid', label: 'Paid' },
  { key: 'Overdue', label: 'Overdue' },
  { key: 'Cancelled', label: 'Cancelled' },
  { key: 'Void', label: 'Void' },
];

const SOURCE_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'Any source' },
  { key: 'SalesOrder', label: 'From sales order' },
  { key: 'Direct', label: 'Direct' },
  { key: 'WebsiteBooking', label: 'Website booking' },
];

export function InvoicesListScreen({ navigate, back }: SalesListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [sourceType, setSourceType] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status, sourceType]);

  const { state, retry } = useCrmData(
    () =>
      fetchSalesInvoices({
        search: term || undefined,
        status: status || undefined,
        sourceType: sourceType || undefined,
        page,
        pageSize: 10,
      }),
    [term, status, sourceType, page],
    'Invoices could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="Sales"
        description="Issued invoices, collection status and outstanding balances."
        eyebrow="Sales · Invoices"
        icon="receipt-outline"
        onBack={back}
        title="Invoices"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search invoice, customer or sales order"
        value={search}
      />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />
      <CrmFilterChips onChange={setSourceType} options={SOURCE_FILTERS} value={sourceType} />

      {state.status === 'loading' ? <CrmLoading label="Loading invoices…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <>
          <CrmSection caption="Across every active invoice" title="Invoice book">
            <CrmMetricGrid
              items={[
                { label: 'Draft', value: `${state.data.summary.draftCount}` },
                { label: 'Outstanding', value: `${state.data.summary.outstandingInvoiceCount}` },
                { label: 'Overdue', value: `${state.data.summary.overdueCount}` },
                {
                  label: 'Invoiced',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.totalInvoiced),
                },
                {
                  label: 'Balance due',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.outstandingAmount),
                },
                {
                  label: 'Collected',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.totalPaid),
                },
              ]}
            />
          </CrmSection>

          <CrmSection
            caption="Newest invoices first"
            right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
            title="Invoice directory"
          >
            {state.data.items.length === 0 ? (
              <CrmEmpty>
                No invoices match this search. Try another term or clear the filters.
              </CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.items.map((item, index) => (
                  <CrmNavRow
                    key={item.id}
                    detail={`${item.invoiceNumber} · ${formatDateOnly(item.invoiceDate)} · due ${formatDateOnly(item.dueDate)}`}
                    extra={
                      item.salesOrderNumber
                        ? `${item.sourceType} · ${item.salesOrderNumber}`
                        : item.sourceType
                    }
                    icon="receipt-outline"
                    last={index === state.data.items.length - 1}
                    onPress={() => navigate({ name: 'invoice', id: item.id })}
                    right={
                      <View style={styles.rightColumn}>
                        <StatusBadge label={item.status} tone={invoiceStatusTone(item.status)} />
                        <Text style={styles.amount}>
                          {formatMoneyFull(item.currencySymbol, item.outstandingAmount)}
                        </Text>
                        <Text style={styles.amountCaption}>due</Text>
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
    gap: 2,
  },
  amount: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyBold,
    fontSize: 10.5,
  },
  amountCaption: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 8.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
