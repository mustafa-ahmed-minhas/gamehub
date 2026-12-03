import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii, spacing } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type EyebrowPillProps = {
  label: string;
  icon?: IconName;
};

export function EyebrowPill({ label, icon = 'shield-checkmark-outline' }: EyebrowPillProps) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon} size={14} color={colors.goldSoft} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.whiteGlow,
    borderColor: 'rgba(214, 169, 80, 0.42)',
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  label: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});