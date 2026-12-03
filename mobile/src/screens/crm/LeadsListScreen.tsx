import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmLeads } from '../../services/crm';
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
  { key: 'Lost', label: 'Lost' },
];

export function LeadsListScreen({ navigate, back }: CrmListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status]);

  const { state, retry } = useCrmData(
    () =>
      fetchCrmLeads({
        search: term || undefined,
        status: status || undefined,
        page,
        pageSize: 10,
      }),
    [term, status, page],
    'Leads could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="CRM"
        description="Every lead in the funnel with source, status, priority and follow-up context."
        eyebrow="CRM · Leads"
        icon="person-add-outline"
        onBack={back}
        title="Leads"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search name, phone, email, organisation or tags"
        value={search}
      />
      <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />

      {state.status === 'loading' ? <CrmLoading label="Loading leads…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <CrmSection
          caption="Newest leads first"
          right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
          title="Lead directory"
        >
          {state.data.items.length === 0 ? (
            <CrmEmpty>
              No leads match this search. Try a different term or clear the status filter.
            </CrmEmpty>
          ) : (
            <View style={styles.list}>
              {state.data.items.map((lead, index) => (
                <CrmNavRow
                  key={lead.id}
                  detail={`${lead.leadNumber} · ${lead.source} · ${lead.daysOpen}d open`}
                  extra={
                    lead.organizationName ??
                    (lead.email || lead.phone || undefined)
                  }
                  icon="person-add-outline"
                  last={index === state.data.items.length - 1}
                  onPress={() => navigate({ name: 'lead', id: lead.id })}
                  right={
                    <View style={styles.badges}>
                      <StatusBadge label={lead.status} tone={leadStatusTone(lead.status)} />
                      {lead.priority !== 'Normal' ? (
                        <StatusBadge
                          label={lead.priority}
                          tone={lead.priority === 'High' || lead.priority === 'Urgent' ? 'warning' : 'neutral'}
                        />
                      ) : null}
                    </View>
                  }
                  title={lead.customerName}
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
