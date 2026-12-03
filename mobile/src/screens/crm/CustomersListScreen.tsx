import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { fetchCrmCustomers } from '../../services/crm';
import type { CrmListProps } from './types';
import {
  CrmEmpty,
  CrmErrorCard,
  CrmLoading,
  CrmNavRow,
  CrmPageHero,
  CrmPager,
  CrmScroll,
  CrmSearchField,
  CrmSection,
  formatMoneyFull,
  membershipTone,
  useCrmData,
  useDebouncedValue,
} from './ui';

export function CustomersListScreen({ navigate, back }: CrmListProps) {
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term]);

  const { state, retry } = useCrmData(
    () =>
      fetchCrmCustomers({
        search: term || undefined,
        page,
        pageSize: 10,
      }),
    [term, page],
    'Customers could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="CRM"
        description="Profiles, membership status, balances and every related lead, deal and booking."
        eyebrow="CRM · Customers"
        icon="people-outline"
        onBack={back}
        title="Customers"
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search name, code, phone, email, city or tags"
        value={search}
      />

      {state.status === 'loading' ? <CrmLoading label="Loading customers…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <CrmSection
          caption="Newest profiles first"
          right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
          title="Customer Directory"
        >
          {state.data.items.length === 0 ? (
            <CrmEmpty>
              No customers match this search. Try a different name, phone number or code.
            </CrmEmpty>
          ) : (
            <View style={styles.list}>
              {state.data.items.map((customer, index) => (
                <CrmNavRow
                  key={customer.id}
                  avatar={customer.initials}
                  detail={`${customer.customerCode} · ${customer.customerType}${customer.city ? ` · ${customer.city}` : ''}`}
                  extra={
                    customer.outstandingBalance > 0
                      ? `${customer.primaryPhone} · Balance ${formatMoneyFull(state.data.currencySymbol, customer.outstandingBalance)}`
                      : customer.primaryPhone
                  }
                  last={index === state.data.items.length - 1}
                  onPress={() => navigate({ name: 'customer', id: customer.id })}
                  right={
                    <View style={styles.badges}>
                      <StatusBadge
                        label={customer.membershipStatus}
                        tone={membershipTone(customer.membershipStatus)}
                      />
                      {customer.isBlacklisted ? (
                        <StatusBadge label="Blacklisted" tone="danger" />
                      ) : null}
                    </View>
                  }
                  title={customer.fullName}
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
