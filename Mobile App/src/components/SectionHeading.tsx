import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, letterSpacings } from '../theme';

type SectionHeadingProps = {
  title: string;
  caption?: string;
};

export function SectionHeading({ title, caption }: SectionHeadingProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 22,
    includeFontPadding: false,
    letterSpacing: letterSpacings.display,
    lineHeight: 25,
    textTransform: 'uppercase',
  },
  caption: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 15,
    marginTop: 2,
  },
});
