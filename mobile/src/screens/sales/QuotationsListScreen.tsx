import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchSalesQuotations } from '../../services/sales';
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
  quotationStatusTone,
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
  { key: 'AcceptedByCustomer', label: 'Accepted' },
  { key: 'ConvertedToSalesOrder', label: 'Converted' },
  { key: 'Expired', label: 'Expired' },
  { key: 'Rejected', label: 'Rejected' },
  { key: 'Cancelled', label: 'Cancelled' },
];

const VALIDITY_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'Any validity' },
  { key: 'valid', label: 'Still valid' },
  { key: 'expiring', label: 'Expiring soon' },
  { key: 'expired', label: 'Expired' },
  { key: 'ready', label: 'Ready for order' },
];

export function QuotationsListScreen({ navigate, back }: SalesListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [validity, setValidity] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status, validity]);

  const { state, retry } = useCrmData(
    () =>
      fetchSalesQuotations({
        search: term || undefined,
        status: status || undefined,
        validity: validity || undefined,
        page,
        pageSize: 10,
      }),
    [term, status, validity, page],
    'Quotations could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="Sales"
        description="Priced proposals, their validity windows and conversion into sales orders."
        eyebrow="Sales · Quotations"
        icon="document-text-outline"
        onBack={back}
        title="Quotations"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search number, customer, phone or opportunity"
        value={search}
      />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />
      <CrmFilterChips onChange={setValidity} options={VALIDITY_FILTERS} value={validity} />

      {state.status === 'loading' ? <CrmLoading label="Loading quotations…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <>
          <CrmSection caption="Across every quotation in the ERP" title="Quotation book">
            <CrmMetricGrid
              items={[
                { label: 'Draft', value: `${state.data.summary.draftCount}` },
                { label: 'In review', value: `${state.data.summary.awaitingReviewCount}` },
                { label: 'Approved', value: `${state.data.summary.approvedCount}` },
                { label: 'Accepted', value: `${state.data.summary.acceptedCount}` },
                { label: 'Expired', value: `${state.data.summary.expiredCount}` },
                {
                  label: 'Quoted value',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.totalQuotedValue),
                },
                {
                  label: 'Accepted value',
                  value: formatMoneyFull(state.data.currencySymbol, state.data.summary.acceptedValue),
                },
              ]}
            />
          </CrmSection>

          <CrmSection
            caption="Newest quotations first"
            right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
            title="Quotation directory"
          >
            {state.data.items.length === 0 ? (
              <CrmEmpty>
                No quotations match this search. Try another term or clear the filters.
              </CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.items.map((item, index) => (
                  <CrmNavRow
                    key={item.id}
                    detail={`${item.quotationNumber} · ${formatDateOnly(item.quotationDate)} · valid to ${formatDateOnly(item.validUntil)}`}
                    extra={
                      item.opportunityNumber
                        ? `${item.customerCode ?? 'Lead'} · ${item.opportunityNumber}`
                        : (item.customerCode ?? item.owner ?? undefined)
                    }
                    icon="document-text-outline"
                    last={index === state.data.items.length - 1}
                    onPress={() => navigate({ name: 'quotation', id: item.id })}
                    right={
                      <View style={styles.rightColumn}>
                        <StatusBadge label={item.status} tone={quotationStatusTone(item.status)} />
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
