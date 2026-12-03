import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, gradients } from '../theme';

const DOT_COUNT = 30;

export function GlowBackground({ children }: PropsWithChildren) {
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.background}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        style={StyleSheet.absoluteFill}
      />

      <LinearGradient
        colors={gradients.goldGlow}
        end={{ x: 1, y: 1 }}
        locations={[0, 0.6, 1]}
        pointerEvents="none"
        start={{ x: 0, y: 0 }}
        style={styles.topGlow}
      />
      <View pointerEvents="none" style={styles.bottomGlow} />

      <View pointerEvents="none" style={styles.dotGrid}>
        {Array.from({ length: DOT_COUNT }, (_, index) => (
          <View key={index} style={styles.dot} />
        ))}
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex: 1,
    overflow: 'hidden',
  },
  topGlow: {
    borderRadius: 180,
    height: 360,
    position: 'absolute',
    right: -150,
    top: -160,
    transform: [{ rotate: '18deg' }],
    width: 360,
  },
  bottomGlow: {
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
    borderRadius: 150,
    height: 300,
    left: -170,
    position: 'absolute',
    top: '48%',
    width: 300,
  },
  dotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    opacity: 0.3,
    position: 'absolute',
    right: 20,
    top: 112,
    width: 90,
  },
  dot: {
    backgroundColor: colors.gold,
    borderRadius: 2,
    height: 2.5,
    width: 2.5,
  },
});