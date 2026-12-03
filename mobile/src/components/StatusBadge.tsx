import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii } from '../theme';

export type StatusTone = 'success' | 'warning' | 'neutral' | 'danger';

type ToneStyle = {
  text: string;
  background: string;
  border: string;
};

export const statusTones: Record<StatusTone, ToneStyle> = {
  success: {
    text: colors.success,
    background: colors.successBackground,
    border: colors.successBorder,
  },
  warning: {
    text: colors.warning,
    background: colors.warningBackground,
    border: colors.warningBorder,
  },
  neutral: {
    text: colors.ivory,
    background: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(255, 255, 255, 0.18)',
  },
  danger: {
    text: colors.danger,
    background: colors.dangerBackground,
    border: colors.dangerBorder,
  },
};

type StatusBadgeProps = {
  label: string;
  tone?: StatusTone;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function StatusBadge({
  label,
  tone = 'neutral',
  dot = false,
  style,
}: StatusBadgeProps) {
  const toneStyle = statusTones[tone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: toneStyle.background, borderColor: toneStyle.border },
        style,
      ]}
    >
      {dot ? (
        <View style={[styles.dot, { backgroundColor: toneStyle.text }]} />
      ) : null}
      <Text style={[styles.label, { color: toneStyle.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dot: {
    borderRadius: 3,
    height: 5,
    width: 5,
  },
  label: {
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 0.7,
    lineHeight: 11,
    textTransform: 'uppercase',
  },
});
