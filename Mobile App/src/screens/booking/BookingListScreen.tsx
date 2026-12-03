import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import type { IconName } from '../../navigation/tabs';
import { fetchBookings, type BookingListView } from '../../services/bookings';
import { colors, fonts } from '../../theme';
import {
  bookingStatusTone,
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
  formatDateOnly,
  formatMoney,
  useCrmData,
  useDebouncedValue,
  type CrmFilterOption,
} from '../crm/ui';
import type { BookingListProps } from './types';

// Status filter keys are BookingStatus enum names; the API parses them case-insensitively.
const STATUS_FILTERS: readonly CrmFilterOption[] = [
  { key: '', label: 'All' },
  { key: 'Pending', label: 'Pending' },
  { key: 'PendingApproval', label: 'Pending Approval' },
  { key: 'Confirmed', label: 'Confirmed' },
  { key: 'CheckedIn', label: 'Checked In' },
  { key: 'InProgress', label: 'In Progress' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
  { key: 'NoShow', label: 'No Show' },
];

type ViewMeta = {
  title: string;
  eyebrow: string;
  description: string;
  icon: IconName;
  empty: string;
  caption: string;
  showStatusFilter: boolean;
};

const VIEW_META: Record<BookingListView, ViewMeta> = {
  all: {
    title: 'All Bookings',
    eyebrow: 'Bookings · Directory',
    description:
      'Every booking across your courts, most recent first. Multi-court checkouts appear as one grouped row.',
    icon: 'albums-outline',
    empty: 'No bookings match this search. Try another term or clear the status filter.',
    caption: 'Most recent first',
    showStatusFilter: true,
  },
  pendingApprovals: {
    title: 'Pending Approvals',
    eyebrow: 'Bookings · Approvals',
    description: 'Bookings and grouped checkouts waiting for an admin decision.',
    icon: 'time-outline',
    empty: 'Nothing is waiting for approval right now.',
    caption: 'Awaiting action',
    showStatusFilter: false,
  },
  confirmed: {
    title: 'Confirmed / Upcoming',
    eyebrow: 'Bookings · Upcoming',
    description: 'Confirmed bookings from today onward, soonest first.',
    icon: 'checkmark-done-outline',
    empty: 'No upcoming confirmed bookings yet.',
    caption: 'Soonest first',
    showStatusFilter: false,
  },
  completed: {
    title: 'Completed',
    eyebrow: 'Bookings · History',
    description: 'Finished bookings, most recent first.',
    icon: 'flag-outline',
    empty: 'No completed bookings yet.',
    caption: 'Most recent first',
    showStatusFilter: false,
  },
  cancelled: {
    title: 'Cancelled',
    eyebrow: 'Bookings · History',
    description: 'Cancelled bookings, most recent first.',
    icon: 'close-circle-outline',
    empty: 'No cancelled bookings to show.',
    caption: 'Most recent first',
    showStatusFilter: false,
  },
};

export function BookingListScreen({ view, back }: BookingListProps) {
  const meta = VIEW_META[view];
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search.trim(), 350);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [term, status, view]);

  const { state, retry } = useCrmData(
    () =>
      fetchBookings({
        view,
        search: term || undefined,
        status: view === 'all' && status ? status : undefined,
        page,
        pageSize: 15,
      }),
    [view, term, status, page],
    'Bookings could not be loaded. Please try again.',
  );

  return (
    <CrmScroll>
      <CrmPageHero
        backLabel="Bookings"
        description={meta.description}
        eyebrow={meta.eyebrow}
        icon={meta.icon}
        onBack={back}
        title={meta.title}
      />

      <CrmSearchField
        onChangeText={setSearch}
        placeholder="Search booking, group, customer, phone or court"
        value={search}
      />
      {meta.showStatusFilter ? (
        <CrmFilterChips onChange={setStatus} options={STATUS_FILTERS} value={status} />
      ) : null}

      {state.status === 'loading' ? <CrmLoading label="Loading bookings…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' ? (
        <CrmSection
          caption={meta.caption}
          right={<StatusBadge label={`${state.data.totalRecords} total`} tone="neutral" />}
          title={meta.title}
        >
          {state.data.items.length === 0 ? (
            <CrmEmpty>{meta.empty}</CrmEmpty>
          ) : (
            <View style={styles.list}>
              {state.data.items.map((item, index) => (
                <CrmNavRow
                  key={item.id}
                  detail={`${formatDateOnly(item.bookingDate)} · ${item.startTime}–${item.endTime} · ${item.courtName}`}
                  extra={
                    item.isGrouped
                      ? `${item.number} · ${item.slotCount} slots · ${item.sportName}`
                      : `${item.number} · ${item.sportName}`
                  }
                  icon={meta.icon}
                  last={index === state.data.items.length - 1}
                  right={
                    <View style={styles.rightColumn}>
                      <StatusBadge label={item.status} tone={bookingStatusTone(item.status)} />
                      <Text style={styles.amount}>
                        {formatMoney(state.data.currencySymbol, item.totalAmount)}
                        {item.balanceAmount > 0 ? ' due' : ''}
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
