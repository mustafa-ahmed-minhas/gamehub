import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesPayments } from '../../services/sales';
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
  paymentStatusTone,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from './ui';

const METHOD_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'Any method' },
  { key: 'Cash', label: 'Cash' },
  { key: 'CreditCard', label: 'Credit Card' },
  { key: 'DebitCard', label: 'Debit Card' },
  { key: 'BankTransfer', label: 'Bank Transfer' },
  { key: 'OnlinePayment', label: 'Online' },
  { key: 'Cheque', label: 'Cheque' },
  { key: 'Other', label: 'Other' },
];

const STATUS_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All' },
  { key: 'Recorded', label: 'Recorded' },
  { key: 'Refunded', label: 'Refunded' },
];

export function PaymentsListScreen({ navigate, back }: SalesListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, method, status]);

  const { state, retry } = useCrmData(
    () =>
      fetchSalesPayments({
        search: term || undefined,
        method: method || undefined,
        status: status || undefined,
        page,
        pageSize: 10,
      }),
    [term, method, status, page],
    'Payments could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="Sales"
        description="Receipts recorded against invoices, with method, reference and collector."
        eyebrow="Sales · Payments"
        icon="wallet-outline"
        onBack={back}
        title="Payments"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search payment, invoice, customer or reference"
        value={search}
      />
      <CrmFilterChips onChange={setMethod} options={METHOD_FILTERS} value={method} />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />

      {state.status === 'loading' ? <CrmLoading label="Loading payments…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <>
          <CrmSection caption="Across every active payment record" title="Collection book">
            <CrmMetricGrid
              items={[
                { label: 'Recorded', value: `${state.data.summary.recordedCount}` },
                { label: 'Refunded', value: `${state.data.summary.refundedCount}` },
                {
                  label: 'Total received',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.totalReceived),
                },
              ]}
            />
          </CrmSection>

          <CrmSection
            caption="Newest payments first"
            right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
            title="Payment directory"
          >
            {state.data.items.length === 0 ? (
              <CrmEmpty>
                No payments match this search. Try another term or clear the filters.
              </CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.items.map((item, index) => (
                  <CrmNavRow
                    key={item.id}
                    detail={`${item.paymentNumber} · ${formatDateOnly(item.paymentDate)}`}
                    extra={`${item.invoiceNumber} · ${item.paymentMethod}`}
                    icon="wallet-outline"
                    last={index === state.data.items.length - 1}
                    onPress={() => navigate({ name: 'payment', id: item.id })}
                    right={
                      <View style={styles.rightColumn}>
                        <StatusBadge label={item.status} tone={paymentStatusTone(item.status)} />
                        <Text style={styles.amount}>
                          {formatMoneyFull(item.currencySymbol, item.amount)}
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
