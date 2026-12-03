import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PreviewNotice } from '../../components/PreviewNotice';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge';
import { SummaryCard } from '../../components/SummaryCard';
import type { IconName } from '../../navigation/tabs';
import { fetchBookingOverview, type BookingOverview } from '../../services/bookings';
import { colors, fonts, gradients, letterSpacings, radii, spacing } from '../../theme';
import {
  bookingStatusTone,
  CrmEmpty,
  CrmErrorCard,
  CrmLoading,
  CrmMetricGrid,
  CrmNavRow,
  CrmScroll,
  CrmSection,
  formatMoney,
  useCrmData,
} from '../crm/ui';
import type { BookingNavigate } from './types';

type CardData = {
  icon: IconName;
  label: string;
  value: string;
  caption: string;
  badge: string;
  tone: StatusTone;
};

function buildCards(data: BookingOverview): readonly CardData[] {
  const { metrics, currencySymbol } = data;

  return [
    {
      icon: 'calendar-outline',
      label: "Today's Bookings",
      value: `${metrics.todaysBookings}`,
      caption: `${metrics.completedToday} completed · ${metrics.inProgress} in progress`,
      badge: metrics.todaysBookings > 0 ? 'On court' : 'Quiet',
      tone: metrics.todaysBookings > 0 ? 'success' : 'neutral',
    },
    {
      icon: 'tennisball-outline',
      label: 'Court Occupancy',
      value: `${metrics.courtsInUse}/${metrics.courtsTotal}`,
      caption: `${metrics.courtOccupancyPercent}% of courts busy today`,
      badge: `${metrics.courtOccupancyPercent}%`,
      tone: metrics.courtOccupancyPercent >= 70 ? 'warning' : 'success',
    },
    {
      icon: 'cash-outline',
      label: "Today's Revenue",
      value: formatMoney(currencySymbol, metrics.todaysRevenue),
      caption: `${metrics.pendingApprovals} approvals · ${metrics.pendingRefunds} refunds pending`,
      badge: metrics.pendingApprovals > 0 ? 'Approvals' : 'Clear',
      tone: metrics.pendingApprovals > 0 ? 'warning' : 'success',
    },
    {
      icon: 'alert-circle-outline',
      label: 'Outstanding',
      value: formatMoney(currencySymbol, metrics.outstandingBalance),
      caption: `${metrics.outstandingCount} bookings with a balance due`,
      badge: metrics.outstandingCount > 0 ? 'Due' : 'Settled',
      tone: metrics.outstandingCount > 0 ? 'danger' : 'success',
    },
  ];
}

export function BookingHomeScreen({ navigate }: { navigate: BookingNavigate }) {
  const { width } = useWindowDimensions();
  const { state, retry } = useCrmData(
    () => fetchBookingOverview(),
    [],
    'Booking data could not be loaded. Please try again.',
  );

  const titleSize = Math.min(48, Math.max(36, Math.round(width * 0.12)));
  const cards = state.status === 'ready' ? buildCards(state.data) : null;

  return (
    <CrmScroll>
      <LinearGradient
        colors={gradients.goldIcon}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.heroIcon}
      >
        <Ionicons color={colors.onGold} name="calendar-outline" size={28} />
      </LinearGradient>

      <Text style={styles.eyebrow}>Bookings overview</Text>
      <Text
        accessibilityRole="header"
        style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 0.95 }]}
      >
        Bookings
      </Text>
      <Text style={styles.description}>
        Court calendar, approvals, occupancy and payments — the daily operations hub, live from
        your GameHub ERP.
      </Text>

      <View style={styles.badges}>
        <StatusBadge
          dot
          label={
            state.status === 'ready'
              ? 'Live data'
              : state.status === 'error'
                ? 'Sync failed'
                : 'Syncing'
          }
          tone={
            state.status === 'error' ? 'danger' : state.status === 'ready' ? 'success' : 'neutral'
          }
        />
        <StatusBadge label="Read only" tone="neutral" />
      </View>

      <PreviewNotice
        icon="cloud-done-outline"
        label="Read-only overview · synced with your GameHub ERP"
        style={styles.notice}
      />

      {state.status === 'loading' ? <CrmLoading label="Loading live booking figures…" /> : null}
      {state.status === 'error' ? <CrmErrorCard message={state.message} onRetry={retry} /> : null}

      {state.status === 'ready' && cards ? (
        <>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <SummaryCard {...cards[0]} style={styles.gridCard} />
              <SummaryCard {...cards[1]} style={styles.gridCard} />
            </View>
            <View style={styles.gridRow}>
              <SummaryCard {...cards[2]} style={styles.gridCard} />
              <SummaryCard {...cards[3]} style={styles.gridCard} />
            </View>
          </View>

          <CrmSection caption="Browse every booking by status" title="Explore Bookings">
            <View style={styles.list}>
              <CrmNavRow
                detail="Every booking across all courts"
                icon="albums-outline"
                onPress={() => navigate({ name: 'list', view: 'all' })}
                title="All Bookings"
              />
              <CrmNavRow
                detail={
                  state.data.metrics.pendingApprovals > 0
                    ? `${state.data.metrics.pendingApprovals} awaiting approval`
                    : 'Nothing awaiting approval'
                }
                icon="time-outline"
                onPress={() => navigate({ name: 'list', view: 'pendingApprovals' })}
                right={
                  state.data.metrics.pendingApprovals > 0 ? (
                    <StatusBadge label={`${state.data.metrics.pendingApprovals}`} tone="warning" />
                  ) : undefined
                }
                title="Pending Approvals"
              />
              <CrmNavRow
                detail={`${state.data.metrics.upcomingConfirmed} confirmed from today onward`}
                icon="checkmark-done-outline"
                onPress={() => navigate({ name: 'list', view: 'confirmed' })}
                title="Confirmed / Upcoming"
              />
              <CrmNavRow
                detail={`${state.data.metrics.completedToday} completed today`}
                icon="flag-outline"
                onPress={() => navigate({ name: 'list', view: 'completed' })}
                title="Completed"
              />
              <CrmNavRow
                detail={`${state.data.metrics.cancelledLast7Days} cancelled in the last 7 days`}
                icon="close-circle-outline"
                last
                onPress={() => navigate({ name: 'list', view: 'cancelled' })}
                title="Cancelled"
              />
            </View>
          </CrmSection>

          <CrmSection caption="Live operational counters across every court" title="Operations">
            <CrmMetricGrid
              items={[
                { label: 'Pending action', value: `${state.data.metrics.pendingAction}` },
                { label: 'Upcoming confirmed', value: `${state.data.metrics.upcomingConfirmed}` },
                {
                  label: 'Pending approvals',
                  value: `${state.data.metrics.pendingApprovals}`,
                  caption: 'grouped checkouts',
                },
                { label: 'Pending refunds', value: `${state.data.metrics.pendingRefunds}` },
                { label: 'Completed today', value: `${state.data.metrics.completedToday}` },
                { label: 'Cancelled (7d)', value: `${state.data.metrics.cancelledLast7Days}` },
                {
                  label: 'Active groups today',
                  value: `${state.data.metrics.activeGroupsToday}`,
                  caption: 'multi-court',
                },
              ]}
            />
          </CrmSection>

          <CrmSection caption="Today's bookings by current status" title="Status Breakdown">
            {state.data.statusBreakdown.length === 0 ? (
              <CrmEmpty>No bookings are scheduled for today yet.</CrmEmpty>
            ) : (
              <CrmMetricGrid
                items={state.data.statusBreakdown.map((item) => ({
                  label: item.status,
                  value: `${item.count}`,
                }))}
              />
            )}
          </CrmSection>

          <CrmSection
            caption="Multi-court checkouts appear as one grouped row"
            title="Today's Schedule"
          >
            {state.data.todaySchedule.length === 0 ? (
              <CrmEmpty>Nothing on the calendar for today. Bookings will appear here.</CrmEmpty>
            ) : (
              <View style={styles.list}>
                {state.data.todaySchedule.map((item, index) => (
                  <CrmNavRow
                    key={`${item.id}-${index}`}
                    detail={`${item.startTime}–${item.endTime} · ${item.courtName}`}
                    extra={`${item.sportName} · ${
                      item.isGrouped && item.groupNumber
                        ? `${item.groupNumber} · ${item.slotCount} slots`
                        : item.bookingNumber
                    }`}
                    icon="time-outline"
                    last={index === state.data.todaySchedule.length - 1}
                    right={
                      <View style={styles.rowRight}>
                        <StatusBadge label={item.status} tone={bookingStatusTone(item.status)} />
                        <Text style={styles.rowAmount}>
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
          </CrmSection>

          <View style={styles.footerNote}>
            <Ionicons color={colors.goldSoft} name="cloud-done-outline" size={14} />
            <Text style={styles.footerText}>
              Read-only Bookings · live from GameHub ERP. Figures refresh each time you open this
              screen.
            </Text>
          </View>
        </>
      ) : null}
    </CrmScroll>
  );
}

const styles = StyleSheet.create({
  heroIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    elevation: 8,
    height: 62,
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: 62,
  },
  eyebrow: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: letterSpacings.eyebrow,
    marginTop: spacing.xl,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    includeFontPadding: false,
    letterSpacing: letterSpacings.display,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  description: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 380,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  notice: {
    marginTop: spacing.lg,
  },
  grid: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridCard: {
    flex: 1,
  },
  list: {
    marginTop: spacing.xs,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  rowAmount: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
  },
  footerNote: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  footerText: {
    color: colors.textMuted,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 16,
  },
});
