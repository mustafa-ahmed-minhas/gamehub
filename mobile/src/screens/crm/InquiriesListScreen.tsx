import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmInquiries } from '../../services/crm';
import type { CrmListProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmFilterChips,
  CrmLoading,
  CrmNavRow,
  CrmPageHero,
  CrmPager,
  CrmScroll,
  CrmSearchField,
  CrmSection,
  leadStatusTone,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from './ui';

const STATUS_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All' },
  { key: 'New', label: 'New' },
  { key: 'Contacted', label: 'Contacted' },
  { key: 'FollowUp', label: 'Follow Up' },
  { key: 'Qualified', label: 'Qualified' },
  { key: 'Pending', label: 'Pending' },
  { key: 'Converted', label: 'Converted' },
  { key: 'Disqualified', label: 'Disqualified' },
];

export function InquiriesListScreen({ navigate, back }: CrmListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status]);

  const { state, retry } = useCrmData(
    () =>
      fetchCrmInquiries({
        search: term || undefined,
        status: status || undefined,
        page,
        pageSize: 10,
      }),
    [term, status, page],
    'Website inquiries could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="CRM"
        description="Enquiries submitted through the public website, with status and priority."
        eyebrow="CRM · Website Inquiries"
        icon="globe-outline"
        onBack={back}
        title="Website Inquiries"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search name, subject, reference or phone"
        value={search}
      />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />

      {state.status === 'loading' ? <CrmLoading label="Loading website inquiries…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <CrmSection
          caption="Newest submissions first · tap for full inquiry"
          right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
          title="Inquiry Inbox"
        >
          {state.data.items.length === 0 ? (
            <CrmEmpty>
              No website inquiries match this search. New submissions will appear here.
            </CrmEmpty>
          ) : (
            <View style={styles.list}>
              {state.data.items.map((inquiry, index) => (
                <CrmNavRow
                  key={inquiry.id}
                  detail={`${inquiry.leadNumber}${inquiry.publicReferenceNumber ? ` · ${inquiry.publicReferenceNumber}` : ''} · ${inquiry.daysOpen}d open`}
                  extra={`${inquiry.customerName}${inquiry.submittedBy ? ` · submitted by ${inquiry.submittedBy}` : ''}`}
                  icon="globe-outline"
                  last={index === state.data.items.length - 1}
                  onPress={() => navigate({ name: 'lead', id: inquiry.id })}
                  right={
                    <View style={styles.badges}>
                      <StatusBadge label={inquiry.status} tone={leadStatusTone(inquiry.status)} />
                      <StatusBadge
                        label={inquiry.priority}
                        tone={
                          inquiry.priority === 'High' || inquiry.priority === 'Urgent'
                            ? 'warning'
                            : 'neutral'
                        }
                      />
                    </View>
                  }
                  title={inquiry.inquirySubject ?? inquiry.customerName}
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
      ) : null}
    </CrmScroll>
  );
}

const styles = StyleSheet.create({
  list: {
    marginTop: 4,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 4,
  },
});
