import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, gradients, letterSpacings } from '../theme';

type BrandMarkProps = {
  size?: number;
  showWordmark?: boolean;
};

export function BrandMark({ size = 46, showWordmark = true }: BrandMarkProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="GameHub Arena"
      style={styles.row}
    >
      <LinearGradient
        colors={gradients.goldIcon}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.icon,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Text style={[styles.glyph, { fontSize: size * 0.74, lineHeight: size * 0.8 }]}>
          G
        </Text>
      </LinearGradient>

      {showWordmark ? (
        <View style={styles.wordmark}>
          <Text style={[styles.name, { fontSize: size * 0.37 }]}>GAMEHUB</Text>
          <Text
            style={[
              styles.arena,
              {
                fontSize: size * 0.215,
                letterSpacing: size * 0.08,
                lineHeight: size * 0.27,
              },
            ]}
          >
            ARENA
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
  glyph: {
    color: colors.onGold,
    fontFamily: fonts.display,
    includeFontPadding: false,
    textAlign: 'center',
  },
  wordmark: {
    justifyContent: 'center',
  },
  name: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyExtraBold,
    letterSpacing: letterSpacings.wordmark,
    lineHeight: undefined,
  },
  arena: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    marginTop: 1,
  },
});