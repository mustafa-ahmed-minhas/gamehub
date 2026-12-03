import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radii, spacing } from '../theme';

type PreviewNoticeProps = {
  label?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
};

export function PreviewNotice({
  label = 'Preview mode · figures below are sample data',
  icon = 'flask-outline',
  style,
}: PreviewNoticeProps) {
  return (
    <View style={[styles.note, style]}>
      <Ionicons color={colors.goldSoft} name={icon} size={14} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    alignItems: 'center',
    backgroundColor: 'rgba(214, 169, 80, 0.08)',
    borderColor: colors.line,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  label: {
    color: colors.textSecondary,
    flex: 1,
    fontFamily: fonts.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.2,
    lineHeight: 15,
  },
});
