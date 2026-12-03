import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, gradients, radii, shadows } from '../theme';

type GlassCardProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}>;

export function GlassCard({ children, style, contentStyle }: GlassCardProps) {
  return (
    <View style={[styles.shadow, style]}>
      <LinearGradient
        colors={gradients.glass}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.surface, contentStyle]}
      >
        <View pointerEvents="none" style={styles.glow} />
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    ...shadows.card,
  },
  surface: {
    backgroundColor: 'rgba(18, 16, 12, 0.88)',
    borderColor: 'rgba(214, 169, 80, 0.36)',
    borderRadius: radii.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  glow: {
    backgroundColor: colors.goldGlow,
    borderRadius: 110,
    height: 220,
    opacity: 0.28,
    position: 'absolute',
    right: -100,
    top: -120,
    width: 220,
  },
});