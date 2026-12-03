import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { IconName } from '../navigation/tabs';
import { colors, fonts, letterSpacings, radii, sizes, spacing } from '../theme';
import { GlassCard } from '../components/GlassCard';
import { PreviewNotice } from '../components/PreviewNotice';
import { SectionHeading } from '../components/SectionHeading';
import { StatusBadge, statusTones, type StatusTone } from '../components/StatusBadge';
import { SummaryCard } from '../components/SummaryCard';
import {
  DashboardError,
  fetchDashboard,
  type DashboardData,
  type DashboardRange,
} from '../services/dashboard';

const RANGES: readonly { key: DashboardRange; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

const PREVIOUS_LABELS: Record<DashboardRange, string> = {
  today: 'yesterday',
  week: 'last week',
  month: 'last month',
};

type DashboardResult =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: DashboardData };

type CardData = {
  icon: IconName;
  label: string;
  value: string;
  caption: string;
  badge: string;
  tone: StatusTone;
};

function formatCompact(value: number): string {
  const trim = (amount: number) => {
    const rounded = Math.round(amount * 10) / 10;
    return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  };

  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) {
    return `${trim(value / 1_000_000)}M`;
  }
  if (absolute >= 1_000) {
    return `${trim(value / 1_000)}K`;
  }
  return `${Math.round(value)}`;
}

function changeBadge(percent: number | null): { badge: string; tone: StatusTone } {
  if (percent === null) {
    return { badge: 'New', tone: 'success' };
  }
  return {
    badge: `${percent > 0 ? '+' : ''}${percent}%`,
    tone: percent < 0 ? 'warning' : 'success',
  };
}

function buildCards(data: DashboardData): readonly CardData[] {
  const { metrics, currencySymbol, range } = data;
  const previous = PREVIOUS_LABELS[range];
  const occupancyCaption =
    range === 'today'
      ? `${metrics.courtsInUse} of ${metrics.courtsTotal} courts in use`
      : `average across ${metrics.periodDays} day${metrics.periodDays === 1 ? '' : 's'}`;

  return [
    {
      icon: 'calendar-outline',
      label: 'Bookings',
      value: `${metrics.bookings}`,
      caption: `vs. ${metrics.bookingsPrevious} ${previous}`,
      ...changeBadge(metrics.bookingsChangePercent),
    },
    {
      icon: 'cash-outline',
      label: 'Revenue',
      value: `${currencySymbol} ${formatCompact(metrics.revenue)}`,
      caption: `vs. ${currencySymbol} ${formatCompact(metrics.revenuePrevious)} ${previous}`,
      ...changeBadge(metrics.revenueChangePercent),
    },
    {
      icon: 'grid-outline',
      label: 'Court Occupancy',
      value: `${Math.round(metrics.occupancyPercent)}%`,
      caption: occupancyCaption,
      badge: 'Live',
      tone: 'warning',
    },
    {
      icon: 'wallet-outline',
      label: 'Pending Payments',
      value: `${metrics.pendingPaymentsCount}`,
      caption: `${currencySymbol} ${formatCompact(metrics.pendingPaymentsAmount)} outstanding`,
      badge: metrics.pendingPaymentsCount > 0 ? 'Review' : 'Clear',
      tone: metrics.pendingPaymentsCount > 0 ? 'danger' : 'success',
    },
  ];
}

function activityIcon(kind: string): IconName {
  switch (kind) {
    case 'payment':
      return 'cash-outline';
    case 'customer':
      return 'person-add-outline';
    case 'request':
      return 'swap-horizontal-outline';
    default:
      return 'calendar-outline';
  }
}

function toTone(value: string): StatusTone {
  return value === 'success' || value === 'warning' || value === 'danger' ? value : 'neutral';
}

function timeAgo(occurredAtUtc: string): string {
  const occurredAt = Date.parse(occurredAtUtc);
  if (Number.isNaN(occurredAt)) {
    return '';
  }

  const minutes = Math.max(0, Math.floor((Date.now() - occurredAt) / 60_000));
  if (minutes < 1) {
    return 'now';
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }
  return `${Math.floor(hours / 24)}d`;
}

function sportIcon(sportName: string): IconName {
  const name = sportName.toLowerCase();
  if (name.includes('padel') || name.includes('tennis')) {
    return 'tennisball-outline';
  }
  if (name.includes('football') || name.includes('soccer')) {
    return 'football-outline';
  }
  if (name.includes('basket')) {
    return 'basketball-outline';
  }
  if (name.includes('cricket')) {
    return 'baseball-outline';
  }
  return 'calendar-outline';
}

function scheduleTone(status: string): StatusTone {
  switch (status) {
    case 'Confirmed':
    case 'Checked In':
    case 'In Progress':
    case 'Completed':
      return 'success';
    case 'Pending':
    case 'Pending Approval':
    case 'Draft':
    case 'Rescheduled':
      return 'warning';
    case 'Cancelled':
    case 'No Show':
      return 'danger';
    default:
      return 'neutral';
  }
}

function formatUpdated(generatedAtUtc: string): string {
  const generatedAt = new Date(generatedAtUtc);
  if (Number.isNaN(generatedAt.getTime())) {
    return '';
  }
  return generatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function DashboardScreen() {
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<DashboardRange>('today');
  const [result, setResult] = useState<DashboardResult>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // The screen is unmounted when another tab is opened, so mounting again
  // (a revisit) always refreshes the figures.
  useEffect(() => {
    let active = true;
    setResult({ status: 'loading' });

    fetchDashboard(range)
      .then((data) => {
        if (active) {
          setResult({ status: 'ready', data });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setResult({
          status: 'error',
          message:
            error instanceof DashboardError
              ? error.message
              : 'The dashboard could not be loaded. Please try again.',
        });
      });

    return () => {
      active = false;
    };
  }, [range, attempt]);

  const horizontalPadding = width < 380 ? spacing.lg : spacing.xxl;
  const titleSize = Math.min(46, Math.max(34, Math.round(width * 0.105)));
  const cards = result.status === 'ready' ? buildCards(result.data) : null;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        {
          maxWidth: sizes.maxContentWidth,
          paddingHorizontal: horizontalPadding,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.kickerRow}>
        <View style={styles.kickerLine} />
        <Text style={styles.kicker}>GameHub Control Center</Text>
      </View>

      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          { fontSize: titleSize, lineHeight: titleSize * 0.93 },
        ]}
      >
        WELCOME BACK,
      </Text>
      <Text
        style={[
          styles.title,
          styles.titleAccent,
          { fontSize: titleSize, lineHeight: titleSize * 0.93 },
        ]}
      >
        ARENA ADMIN
      </Text>

      <Text style={styles.copy}>
        Here's what is happening across your arena today.
      </Text>

      <View style={styles.metaRow}>
        <StatusBadge dot label="All systems operational" tone="success" />
        <StatusBadge
          label={
            result.status === 'ready'
              ? 'Live data'
              : result.status === 'error'
                ? 'Sync failed'
                : 'Syncing'
          }
          tone={result.status === 'error' ? 'danger' : 'neutral'}
        />
      </View>

      <PreviewNotice
        icon="cloud-done-outline"
        label="Live data · synced with your GameHub ERP"
        style={styles.notice}
      />

      <View accessibilityRole="tablist" style={styles.ranges}>
        {RANGES.map((option) => {
          const active = option.key === range;
          return (
            <Pressable
              key={option.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setRange(option.key)}
              style={[styles.rangeTab, active && styles.rangeTabActive]}
            >
              <Text style={[styles.rangeLabel, active && styles.rangeLabelActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {result.status === 'loading' ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={colors.gold} size="small" />
          <Text style={styles.stateText}>Loading live dashboard figures…</Text>
        </View>
      ) : null}

      {result.status === 'error' ? (
        <GlassCard contentStyle={styles.stateContent} style={styles.section}>
          <Ionicons color={colors.danger} name="alert-circle-outline" size={20} />
          <Text style={styles.stateTitle}>Dashboard unavailable</Text>
          <Text style={styles.stateText}>{result.message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAttempt((value) => value + 1)}
            style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
          >
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </GlassCard>
      ) : null}

      {result.status === 'ready' && cards ? (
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

          <GlassCard contentStyle={styles.sectionContent} style={styles.section}>
            <SectionHeading caption="Latest operational updates" title="Recent Activity" />
            {result.data.recentActivity.length === 0 ? (
              <Text style={styles.emptyText}>
                No activity yet today. New bookings and payments will appear here.
              </Text>
            ) : (
              <View style={styles.list}>
                {result.data.recentActivity.map((item, index) => {
                  const tone = statusTones[toTone(item.tone)];
                  return (
                    <View
                      key={`${item.kind}-${item.occurredAtUtc}-${index}`}
                      style={[styles.activityRow, index > 0 && styles.rowDivider]}
                    >
                      <View
                        style={[styles.activityIcon, { backgroundColor: tone.background }]}
                      >
                        <Ionicons color={tone.text} name={activityIcon(item.kind)} size={15} />
                      </View>
                      <View style={styles.activityText}>
                        <Text style={styles.activityTitle}>{item.title}</Text>
                        <Text style={styles.activityDetail}>{item.detail}</Text>
                      </View>
                      <Text style={styles.activityTime}>{timeAgo(item.occurredAtUtc)}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </GlassCard>

          <GlassCard contentStyle={styles.sectionContent} style={styles.section}>
            <SectionHeading
              caption="Upcoming bookings in chronological order"
              title="Today's Schedule"
            />
            {result.data.todaySchedule.length === 0 ? (
              <Text style={styles.emptyText}>No bookings are scheduled for today.</Text>
            ) : (
              <View style={styles.list}>
                {result.data.todaySchedule.map((item, index) => (
                  <View
                    key={`${item.startTime}-${item.customerName}-${index}`}
                    style={[styles.scheduleRow, index > 0 && styles.rowDivider]}
                  >
                    <Text style={styles.scheduleTime}>{item.startTime}</Text>
                    <View style={styles.scheduleText}>
                      <Text style={styles.scheduleName}>{item.customerName}</Text>
                      <View style={styles.scheduleMeta}>
                        <Ionicons
                          color={colors.goldSoft}
                          name={sportIcon(item.sportName)}
                          size={11}
                        />
                        <Text style={styles.scheduleCourt}>{item.courtName}</Text>
                      </View>
                    </View>
                    <StatusBadge label={item.status} tone={scheduleTone(item.status)} />
                  </View>
                ))}
              </View>
            )}
          </GlassCard>

          <View style={styles.footerNote}>
            <Ionicons color={colors.goldSoft} name="cloud-done-outline" size={14} />
            <Text style={styles.footerText}>
              Live figures from GameHub ERP
              {formatUpdated(result.data.generatedAtUtc)
                ? ` · updated ${formatUpdated(result.data.generatedAtUtc)}`
                : ''}
              . Figures refresh each time you open this screen.
            </Text>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    alignSelf: 'center',
    paddingBottom: spacing.xxl,
    paddingTop: spacing.xl,
    width: '100%',
  },
  kickerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kickerLine: {
    backgroundColor: colors.gold,
    borderRadius: 1,
    height: 2,
    width: 18,
  },
  kicker: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: letterSpacings.eyebrow,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    includeFontPadding: false,
    letterSpacing: letterSpacings.display,
    marginTop: spacing.sm,
  },
  titleAccent: {
    color: colors.goldSoft,
  },
  copy: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: spacing.sm,
    maxWidth: 340,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  notice: {
    marginTop: spacing.lg,
  },
  ranges: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: spacing.lg,
    padding: 4,
  },
  rangeTab: {
    alignItems: 'center',
    borderRadius: radii.pill,
    flex: 1,
    paddingVertical: 8,
  },
  rangeTabActive: {
    backgroundColor: colors.gold,
  },
  rangeLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 10,
    letterSpacing: 0.3,
  },
  rangeLabelActive: {
    color: colors.onGold,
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
  section: {
    marginTop: spacing.lg,
  },
  sectionContent: {
    padding: spacing.lg + 2,
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  stateContent: {
    padding: spacing.lg + 2,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing.sm,
  },
  stateText: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(214, 169, 80, 0.14)',
    borderColor: colors.line,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  retryButtonPressed: {
    opacity: 0.7,
  },
  retryLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  list: {
    marginTop: spacing.xs,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 17,
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
  },
  rowDivider: {
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
  },
  activityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 12,
  },
  activityIcon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  activityText: {
    flex: 1,
  },
  activityTitle: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
  },
  activityDetail: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
  activityTime: {
    color: colors.textSubtle,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  scheduleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 12,
  },
  scheduleTime: {
    color: colors.goldSoft,
    fontFamily: fonts.display,
    fontSize: 18,
    letterSpacing: 0.4,
    lineHeight: 21,
    width: 46,
  },
  scheduleText: {
    flex: 1,
  },
  scheduleName: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
  },
  scheduleMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  scheduleCourt: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
  },
  footerNote: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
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
