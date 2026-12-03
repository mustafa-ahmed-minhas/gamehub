import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, gradients, radii, shadows, sizes, spacing } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type GoldButtonProps = {
  label: string;
  icon?: IconName;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function GoldButton({
  label,
  icon,
  onPress,
  disabled = false,
  loading = false,
  style,
}: GoldButtonProps) {
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.shadow,
        style,
        pressed && !inactive && styles.pressed,
        inactive && styles.disabled,
      ]}
    >
      <LinearGradient
        colors={gradients.gold}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.surface}
      >
        <Text style={styles.label}>{label}</Text>
        {loading ? (
          <ActivityIndicator color={colors.onGold} size="small" />
        ) : icon ? (
          <Ionicons name={icon} size={18} color={colors.onGold} />
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadow: {
    backgroundColor: colors.gold,
    borderRadius: radii.lg,
    ...shadows.button,
  },
  surface: {
    alignItems: 'center',
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.sm + 2,
    height: sizes.buttonHeight,
    justifyContent: 'center',
  },
  label: {
    color: colors.onGold,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 15,
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.6,
  },
});