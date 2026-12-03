import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii, spacing } from '../theme';

export type StatItem = {
  value: string;
  label: string;
};

type StatStripProps = {
  stats: readonly StatItem[];
};

export function StatStrip({ stats }: StatStripProps) {
  return (
    <View style={styles.container}>
      {stats.map((stat, index) => (
        <View
          key={stat.label}
          style={[styles.item, index < stats.length - 1 ? styles.divider : null]}
        >
          <Text style={styles.value}>{stat.value}</Text>
          <Text style={styles.label}>{stat.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: colors.line,
    borderRadius: radii.xl,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  item: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: spacing.xs,
    paddingVertical: 14,
  },
  divider: {
    borderColor: colors.lineSoft,
    borderRightWidth: 1,
  },
  value: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 26,
    letterSpacing: 0.4,
    lineHeight: 29,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodyBold,
    fontSize: 9.5,
    lineHeight: 13,
    marginTop: 1,
    textAlign: 'center',
  },
});