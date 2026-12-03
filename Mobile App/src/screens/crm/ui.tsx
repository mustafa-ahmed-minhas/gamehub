import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GlassCard } from '../../components/GlassCard';
import { SectionHeading } from '../../components/SectionHeading';
import { StatusBadge, statusTones, type StatusTone } from '../../components/StatusBadge';
import type { IconName } from '../../navigation/tabs';
import { CrmError, type CrmActivity } from '../../services/crm';
import { colors, fonts, gradients, letterSpacings, radii, sizes, spacing } from '../../theme';

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatCompact(value: number): string {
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

export function formatAmount(value: number): string {
  return value.toLocaleString([], { maximumFractionDigits: 0 });
}

export function formatMoney(currencySymbol: string, value: number): string {
  return `${currencySymbol} ${formatCompact(value)}`;
}

export function formatMoneyFull(currencySymbol: string, value: number): string {
  return `${currencySymbol} ${formatAmount(value)}`;
}

export function formatDateOnly(value: string | null): string {
  if (!value) {
    return '';
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(value: string): string {
  const date = Date.parse(value);
  if (Number.isNaN(date)) {
    return '';
  }
  const minutes = Math.max(0, Math.floor((Date.now() - date) / 60_000));
  if (minutes < 1) {
    return 'now';
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  return `${Math.floor(hours / 24)}d ago`;
}

export function leadStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Qualified':
    case 'Converted':
      return 'success';
    case 'Disqualified':
    case 'Lost':
      return 'danger';
    case 'New':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function opportunityStageTone(stage: string, isOverdue: boolean): StatusTone {
  if (isOverdue) {
    return 'danger';
  }
  switch (stage) {
    case 'Won':
      return 'success';
    case 'Lost':
      return 'danger';
    case 'On Hold':
      return 'neutral';
    case 'Qualification':
    case 'Needs Analysis':
      return 'neutral';
    default:
      return 'warning';
  }
}

export function bookingStatusTone(status: string): StatusTone {
  switch (status) {
    case 'Completed':
    case 'Confirmed':
    case 'Checked In':
    case 'In Progress':
      return 'success';
    case 'Cancelled':
    case 'No Show':
      return 'danger';
    default:
      return 'warning';
  }
}

export function membershipTone(status: string): StatusTone {
  switch (status) {
    case 'Active Member':
      return 'success';
    case 'Expired':
      return 'danger';
    default:
      return 'neutral';
  }
}

// ---------------------------------------------------------------------------
// Data loading hook
// ---------------------------------------------------------------------------

export type CrmAsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

export function useCrmData<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
  fallbackMessage: string,
) {
  const [state, setState] = useState<CrmAsyncState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading' });

    loader()
      .then((data) => {
        if (active) {
          setState({ status: 'ready', data });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setState({
          status: 'error',
          message: error instanceof CrmError ? error.message : fallbackMessage,
        });
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  return {
    state,
    retry: () => setAttempt((value) => value + 1),
  };
}

export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

// ---------------------------------------------------------------------------
// Layout primitives
// ---------------------------------------------------------------------------

export function CrmScroll({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const horizontalPadding = width < 380 ? spacing.lg : spacing.xxl;

  return (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        { maxWidth: sizes.maxContentWidth, paddingHorizontal: horizontalPadding },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

export function CrmBackLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.backLink, pressed && styles.pressedOpacity]}
    >
      <Ionicons color={colors.goldSoft} name="chevron-back" size={14} />
      <Text style={styles.backLabel}>{label}</Text>
    </Pressable>
  );
}

type CrmPageHeroProps = {
  icon?: IconName;
  initials?: string;
  eyebrow: string;
  title: string;
  description?: string;
  backLabel?: string;
  onBack?: () => void;
  meta?: ReactNode;
};

export function CrmPageHero({
  icon,
  initials,
  eyebrow,
  title,
  description,
  backLabel,
  onBack,
  meta,
}: CrmPageHeroProps) {
  const { width } = useWindowDimensions();
  const titleSize = Math.min(40, Math.max(31, Math.round(width * 0.1)));

  return (
    <>
      {onBack && backLabel ? <CrmBackLink label={backLabel} onPress={onBack} /> : null}

      <LinearGradient
        colors={gradients.goldIcon}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.heroIcon}
      >
        {initials ? (
          <Text style={styles.heroInitials}>{initials}</Text>
        ) : (
          <Ionicons color={colors.onGold} name={icon ?? 'people-outline'} size={26} />
        )}
      </LinearGradient>

      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text
        accessibilityRole="header"
        style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 0.95 }]}
      >
        {title}
      </Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {meta ? <View style={styles.heroMeta}>{meta}</View> : null}
    </>
  );
}

export function CrmLoading({ label }: { label: string }) {
  return (
    <View style={styles.stateCard}>
      <ActivityIndicator color={colors.gold} size="small" />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

export function CrmErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <GlassCard contentStyle={styles.stateContent} style={styles.section}>
      <Ionicons color={colors.danger} name="alert-circle-outline" size={20} />
      <Text style={styles.stateTitle}>Something went wrong</Text>
      <Text style={styles.stateText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed && styles.pressedOpacity]}
      >
        <Text style={styles.retryLabel}>Try again</Text>
      </Pressable>
    </GlassCard>
  );
}

type CrmSectionProps = {
  title: string;
  caption?: string;
  right?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function CrmSection({ title, caption, right, children, style }: CrmSectionProps) {
  return (
    <GlassCard contentStyle={styles.sectionContent} style={[styles.section, style]}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionHeadText}>
          <SectionHeading caption={caption} title={title} />
        </View>
        {right ? <View style={styles.sectionHeadRight}>{right}</View> : null}
      </View>
      {children}
    </GlassCard>
  );
}

export function CrmEmpty({ children }: { children: string }) {
  return <Text style={styles.emptyText}>{children}</Text>;
}

// ---------------------------------------------------------------------------
// Search, filters, pagination
// ---------------------------------------------------------------------------

export function CrmSearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.searchField}>
      <Ionicons color={colors.textSubtle} name="search-outline" size={16} />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        returnKeyType="search"
        selectionColor={colors.gold}
        style={styles.searchInput}
        value={value}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityLabel="Clear search"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => onChangeText('')}
        >
          <Ionicons color={colors.textMuted} name="close-circle" size={16} />
        </Pressable>
      ) : null}
    </View>
  );
}

export type CrmFilterOption = { key: string; label: string };

export function CrmFilterChips({
  options,
  value,
  onChange,
}: {
  options: readonly CrmFilterOption[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <ScrollView
      contentContainerStyle={styles.chipRow}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroll}
    >
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key || 'all'}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function CrmPager({
  page,
  totalPages,
  totalRecords,
  onPrevious,
  onNext,
}: {
  page: number;
  totalPages: number;
  totalRecords: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <View style={styles.pager}>
      <Pressable
        accessibilityRole="button"
        disabled={page <= 1}
        onPress={onPrevious}
        style={[styles.pagerButton, page <= 1 && styles.pagerButtonDisabled]}
      >
        <Ionicons
          color={page <= 1 ? colors.textSubtle : colors.goldSoft}
          name="chevron-back"
          size={14}
        />
        <Text style={[styles.pagerLabel, page <= 1 && styles.pagerLabelDisabled]}>Prev</Text>
      </Pressable>
      <Text style={styles.pagerInfo}>
        Page {page} of {totalPages} · {totalRecords} total
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={page >= totalPages}
        onPress={onNext}
        style={[styles.pagerButton, page >= totalPages && styles.pagerButtonDisabled]}
      >
        <Text
          style={[styles.pagerLabel, page >= totalPages && styles.pagerLabelDisabled]}
        >
          Next
        </Text>
        <Ionicons
          color={page >= totalPages ? colors.textSubtle : colors.goldSoft}
          name="chevron-forward"
          size={14}
        />
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Rows and detail blocks
// ---------------------------------------------------------------------------

type CrmNavRowProps = {
  icon?: IconName;
  title: string;
  detail?: string;
  extra?: string;
  right?: ReactNode;
  avatar?: string;
  onPress?: () => void;
  last?: boolean;
};

export function CrmNavRow({
  icon,
  title,
  detail,
  extra,
  right,
  avatar,
  onPress,
  last = false,
}: CrmNavRowProps) {
  const body = (
    <View style={[styles.row, !last && styles.rowDivider, onPress && styles.rowPressable]}>
      {avatar ? (
        <View style={styles.avatarTile}>
          <Text style={styles.avatarText}>{avatar}</Text>
        </View>
      ) : (
        <View style={styles.rowIcon}>
          <Ionicons color={colors.goldSoft} name={icon ?? 'ellipse-outline'} size={15} />
        </View>
      )}
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={styles.rowTitle}>
          {title}
        </Text>
        {detail ? (
          <Text numberOfLines={1} style={styles.rowDetail}>
            {detail}
          </Text>
        ) : null}
        {extra ? (
          <Text numberOfLines={1} style={styles.rowDetail}>
            {extra}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.rowRight}>{right}</View> : null}
      {onPress ? (
        <Ionicons color={colors.textSubtle} name="chevron-forward" size={14} />
      ) : null}
    </View>
  );

  if (!onPress) {
    return body;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressedOpacity}
    >
      {body}
    </Pressable>
  );
}

export function CrmInfoRow({
  label,
  value,
  first = false,
}: {
  label: string;
  value: string | null;
  first?: boolean;
}) {
  if (!value) {
    return null;
  }

  return (
    <View style={[styles.infoRow, !first && styles.infoDivider]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export function CrmNote({ label, text }: { label: string; text: string | null }) {
  if (!text) {
    return null;
  }

  return (
    <View style={styles.note}>
      <Text style={styles.noteLabel}>{label}</Text>
      <Text style={styles.noteText}>{text}</Text>
    </View>
  );
}

export function CrmLinkButton({
  icon,
  label,
  detail,
  onPress,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkButton, pressed && styles.pressedOpacity]}
    >
      <View style={styles.linkIcon}>
        <Ionicons color={colors.goldSoft} name={icon} size={16} />
      </View>
      <View style={styles.linkText}>
        <Text style={styles.linkLabel}>{label}</Text>
        {detail ? <Text style={styles.linkDetail}>{detail}</Text> : null}
      </View>
      <Ionicons color={colors.goldSoft} name="arrow-forward" size={16} />
    </Pressable>
  );
}

export function CrmMetricGrid({
  items,
}: {
  items: readonly { label: string; value: string; caption?: string }[];
}) {
  return (
    <View style={styles.metricGrid}>
      {items.map((item) => (
        <View key={item.label} style={styles.metricTile}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.metricValue}>
            {item.value}
          </Text>
          <Text style={styles.metricLabel}>{item.label}</Text>
          {item.caption ? <Text style={styles.metricCaption}>{item.caption}</Text> : null}
        </View>
      ))}
    </View>
  );
}

export function CrmActivityList({ activities }: { activities: readonly CrmActivity[] }) {
  if (activities.length === 0) {
    return <CrmEmpty>No activity has been logged for this record yet.</CrmEmpty>;
  }

  return (
    <View style={styles.list}>
      {activities.map((activity, index) => (
        <View key={activity.id} style={[styles.row, index > 0 && styles.rowDivider]}>
          <View
            style={[
              styles.rowIcon,
              { backgroundColor: statusTones[activity.isCompleted ? 'success' : 'warning'].background },
            ]}
          >
            <Ionicons
              color={statusTones[activity.isCompleted ? 'success' : 'warning'].text}
              name="chatbubbles-outline"
              size={15}
            />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{activity.subject}</Text>
            <Text style={styles.rowDetail}>
              {activity.type} · {formatDateTime(activity.activityDateUtc)} · {activity.createdBy}
            </Text>
            {activity.followUpDueAtUtc ? (
              <Text style={styles.rowDetail}>
                Follow-up due {formatDateTime(activity.followUpDueAtUtc)}
              </Text>
            ) : null}
            {activity.description ? (
              <Text style={styles.activityBody}>{activity.description}</Text>
            ) : null}
          </View>
          <StatusBadge
            label={activity.isCompleted ? 'Done' : 'Open'}
            tone={activity.isCompleted ? 'success' : 'warning'}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    alignSelf: 'center',
    paddingBottom: spacing.xxl,
    paddingTop: spacing.xl,
    width: '100%',
  },
  pressedOpacity: {
    opacity: 0.65,
  },
  backLink: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.whiteGlow,
    borderColor: colors.lineSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
  },
  backLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    elevation: 8,
    height: 58,
    justifyContent: 'center',
    marginTop: spacing.lg,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: 58,
  },
  heroInitials: {
    color: colors.onGold,
    fontFamily: fonts.display,
    fontSize: 22,
    includeFontPadding: false,
    letterSpacing: 0.5,
  },
  eyebrow: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: letterSpacings.eyebrow,
    marginTop: spacing.lg,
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
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 8,
    maxWidth: 380,
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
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
    backgroundColor: colors.gold,
    borderRadius: radii.pill,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
  },
  retryLabel: {
    color: colors.onGold,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 10.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionContent: {
    padding: spacing.lg + 2,
  },
  sectionHead: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionHeadText: {
    flex: 1,
  },
  sectionHeadRight: {
    marginLeft: spacing.sm,
    paddingTop: 2,
  },
  emptyText: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 17,
    marginTop: spacing.sm,
  },
  searchField: {
    alignItems: 'center',
    backgroundColor: colors.fieldBackground,
    borderColor: colors.fieldBorder,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
  },
  searchInput: {
    color: colors.textPrimary,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12.5,
    paddingVertical: 0,
  },
  chipScroll: {
    marginTop: spacing.md,
  },
  chipRow: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  chip: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  chipLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  chipLabelActive: {
    color: colors.onGold,
  },
  pager: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
  },
  pagerButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  pagerButtonDisabled: {
    opacity: 0.45,
  },
  pagerLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  pagerLabelDisabled: {
    color: colors.textSubtle,
  },
  pagerInfo: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9.5,
  },
  list: {
    marginTop: spacing.xs,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 12,
  },
  rowPressable: {
    marginHorizontal: -spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  rowDivider: {
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
  },
  rowIcon: {
    alignItems: 'center',
    backgroundColor: colors.whiteGlow,
    borderColor: colors.lineSoft,
    borderRadius: 11,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  avatarTile: {
    alignItems: 'center',
    backgroundColor: 'rgba(214, 169, 80, 0.14)',
    borderColor: colors.line,
    borderRadius: 17,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  avatarText: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 12.5,
    lineHeight: 17,
  },
  rowDetail: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
  activityBody: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 15,
    marginTop: 4,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  infoRow: {
    paddingVertical: 9,
  },
  infoDivider: {
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
  },
  infoLabel: {
    color: colors.textSubtle,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  infoValue: {
    color: colors.textPrimary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  note: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: spacing.sm,
    padding: spacing.md,
  },
  noteLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  noteText: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 3,
  },
  linkButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(214, 169, 80, 0.1)',
    borderColor: colors.line,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  linkIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(214, 169, 80, 0.16)',
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  linkText: {
    flex: 1,
  },
  linkLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  linkDetail: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  metricTile: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: colors.lineSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
    padding: spacing.md,
  },
  metricValue: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 22,
    includeFontPadding: false,
    letterSpacing: 0.3,
    lineHeight: 25,
  },
  metricLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 0.7,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  metricCaption: {
    color: colors.textSubtle,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9.5,
    lineHeight: 13,
    marginTop: 2,
  },
});
