import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { IconName } from '../navigation/tabs';
import { colors, fonts, gradients, letterSpacings, radii, sizes, spacing } from '../theme';
import { GlassCard } from './GlassCard';
import { SectionHeading } from './SectionHeading';
import { StatusBadge } from './StatusBadge';

export type ModuleFeature = {
  icon: IconName;
  label: string;
  hint: string;
};

type ModulePlaceholderProps = {
  icon: IconName;
  eyebrow: string;
  title: string;
  description: string;
  features: readonly ModuleFeature[];
};

export function ModulePlaceholder({
  icon,
  eyebrow,
  title,
  description,
  features,
}: ModulePlaceholderProps) {
  const { width } = useWindowDimensions();
  const horizontalPadding = width < 380 ? spacing.lg : spacing.xxl;
  const titleSize = Math.min(48, Math.max(36, Math.round(width * 0.12)));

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
      <LinearGradient
        colors={gradients.goldIcon}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.heroIcon}
      >
        <Ionicons color={colors.onGold} name={icon} size={28} />
      </LinearGradient>

      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          { fontSize: titleSize, lineHeight: titleSize * 0.95 },
        ]}
      >
        {title}
      </Text>
      <Text style={styles.description}>{description}</Text>

      <View style={styles.badges}>
        <StatusBadge dot label="In development" tone="warning" />
        <StatusBadge label="UI only" tone="neutral" />
      </View>

      <GlassCard contentStyle={styles.cardContent} style={styles.card}>
        <SectionHeading
          caption="Planned capabilities for this module"
          title="What's coming"
        />

        <View style={styles.features}>
          {features.map((feature, index) => (
            <View
              key={feature.label}
              style={[styles.featureRow, index > 0 && styles.featureDivider]}
            >
              <View style={styles.featureIcon}>
                <Ionicons color={colors.goldSoft} name={feature.icon} size={16} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureLabel}>{feature.label}</Text>
                <Text style={styles.featureHint}>{feature.hint}</Text>
              </View>
              <StatusBadge label="Planned" tone="neutral" />
            </View>
          ))}
        </View>
      </GlassCard>

      <View style={styles.footerNote}>
        <Ionicons
          color={colors.goldSoft}
          name="information-circle-outline"
          size={15}
        />
        <Text style={styles.footerText}>
          This module is a design preview. ERP data and actions will be wired in a
          later phase.
        </Text>
      </View>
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
  heroIcon: {
    alignItems: 'center',
    borderRadius: radii.lg,
    height: 62,
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    width: 62,
    elevation: 8,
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
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  card: {
    marginTop: spacing.xl,
  },
  cardContent: {
    padding: spacing.lg + 2,
  },
  features: {
    marginTop: spacing.sm,
  },
  featureRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 13,
  },
  featureDivider: {
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
  },
  featureIcon: {
    alignItems: 'center',
    backgroundColor: colors.whiteGlow,
    borderColor: colors.lineSoft,
    borderRadius: 11,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  featureText: {
    flex: 1,
  },
  featureLabel: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 12.5,
    lineHeight: 17,
  },
  featureHint: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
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
