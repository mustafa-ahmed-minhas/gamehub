import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, gradients, spacing } from '../theme';
import type { IconName } from '../navigation/tabs';
import { GlassCard } from './GlassCard';
import { StatusBadge, type StatusTone } from './StatusBadge';

type SummaryCardProps = {
  icon: IconName;
  label: string;
  value: string;
  caption?: string;
  badge?: string;
  tone?: StatusTone;
  style?: StyleProp<ViewStyle>;
};

export function SummaryCard({
  icon,
  label,
  value,
  caption,
  badge,
  tone = 'neutral',
  style,
}: SummaryCardProps) {
  return (
    <GlassCard contentStyle={styles.content} style={style}>
      <View style={styles.topRow}>
        <LinearGradient
          colors={gradients.goldIcon}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.iconTile}
        >
          <Ionicons color={colors.onGold} name={icon} size={17} />
        </LinearGradient>
        {badge ? <StatusBadge label={badge} tone={tone} /> : null}
      </View>

      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconTile: {
    alignItems: 'center',
    borderRadius: 11,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  value: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 29,
    includeFontPadding: false,
    letterSpacing: 0.4,
    lineHeight: 32,
    marginTop: spacing.md,
  },
  label: {
    color: colors.textSecondary,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    lineHeight: 13,
    marginTop: 1,
    textTransform: 'uppercase',
  },
  caption: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 3,
  },
});
