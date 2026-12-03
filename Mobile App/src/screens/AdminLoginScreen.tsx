import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark } from '../components/BrandMark';
import { Checkbox } from '../components/Checkbox';
import { EyebrowPill } from '../components/EyebrowPill';
import { FormField } from '../components/FormField';
import { GlassCard } from '../components/GlassCard';
import { GlowBackground } from '../components/GlowBackground';
import { GoldButton } from '../components/GoldButton';
import { StatStrip, type StatItem } from '../components/StatStrip';
import { AuthError, login, type LoginUser } from '../services/auth';
import { saveAccessToken } from '../services/session';
import {
  colors,
  fonts,
  letterSpacings,
  radii,
  sizes,
  spacing,
} from '../theme';

const loginStats: readonly StatItem[] = [
  { value: '12+', label: 'Premium Courts' },
  { value: '2500+', label: 'Happy Players' },
  { value: '15K+', label: 'Bookings' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AdminLoginScreenProps = {
  onSignIn?: (user: LoginUser) => void;
};

type FieldErrors = {
  email?: string;
  password?: string;
};

export function AdminLoginScreen({ onSignIn }: AdminLoginScreenProps) {
  const { width, height } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const updateEmail = (value: string) => {
    setEmail(value);
    setFieldErrors((current) => (current.email ? { ...current, email: undefined } : current));
    setFormError(null);
  };

  const updatePassword = (value: string) => {
    setPassword(value);
    setFieldErrors((current) =>
      current.password ? { ...current, password: undefined } : current,
    );
    setFormError(null);
  };

  const handleSignIn = async () => {
    if (submittingRef.current) {
      return;
    }

    const trimmedEmail = email.trim();
    const nextErrors: FieldErrors = {};

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      setFormError(null);
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setFieldErrors({});
    setFormError(null);
    Keyboard.dismiss();

    try {
      const session = await login(trimmedEmail, password);

      try {
        await saveAccessToken(session.accessToken);
      } catch {
        throw new AuthError(
          'unexpected',
          "We couldn't securely save your session on this device. Please try again.",
        );
      }

      if (mountedRef.current) {
        onSignIn?.(session.user);
      }
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }

      if (error instanceof AuthError) {
        const emailError = error.fieldErrors.email;
        const passwordError = error.fieldErrors.password;
        setFieldErrors({ email: emailError, password: passwordError });
        setFormError(emailError || passwordError ? null : error.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const compact = height < 730;
  const horizontalPadding = width < 380 ? spacing.lg : spacing.xxl;
  const cardPadding = width < 380 ? spacing.lg : spacing.xxl;
  const headlineSize = Math.min(50, Math.max(34, Math.round(width * 0.115)));

  return (
    <GlowBackground>
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            bounces={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: horizontalPadding },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.content}>
              <View style={styles.topBar}>
                <BrandMark size={44} />
                <View style={styles.adminPill}>
                  <View style={styles.adminDot} />
                  <Text style={styles.adminPillText}>ADMIN</Text>
                </View>
              </View>

              <View style={[styles.hero, compact && styles.heroCompact]}>
                <EyebrowPill label="GameHub ERP" />
                <View style={styles.headline}>
                  <Text
                    accessibilityRole="header"
                    style={[
                      styles.title,
                      { fontSize: headlineSize, lineHeight: headlineSize * 0.94 },
                    ]}
                  >
                    MANAGE YOUR ARENA
                  </Text>
                  <Text
                    style={[
                      styles.title,
                      styles.titleAccent,
                      { fontSize: headlineSize, lineHeight: headlineSize * 0.94 },
                    ]}
                  >
                    LIKE NEVER BEFORE
                  </Text>
                </View>
                {!compact ? (
                  <Text style={styles.heroCopy}>
                    Oversee bookings, courts, customers, staff and daily operations
                    from one secure place.
                  </Text>
                ) : null}
              </View>

              <GlassCard
                contentStyle={{ padding: cardPadding }}
                style={styles.card}
              >
                <Text style={styles.cardLabel}>Secure Access</Text>
                <Text style={styles.cardTitle}>Welcome Back</Text>
                <Text style={styles.cardCopy}>
                  Sign in to access the GameHub ERP Management System.
                </Text>

                <View style={styles.form}>
                  <FormField
                    autoComplete="email"
                    autoCapitalize="none"
                    error={fieldErrors.email}
                    icon="mail-outline"
                    keyboardType="email-address"
                    label="Email Address"
                    onChangeText={updateEmail}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    returnKeyType="next"
                    textContentType="username"
                    value={email}
                  />
                  <FormField
                    ref={passwordRef}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    error={fieldErrors.password}
                    icon="lock-closed-outline"
                    label="Password"
                    onChangeText={updatePassword}
                    onSubmitEditing={handleSignIn}
                    returnKeyType="go"
                    secure
                    textContentType="password"
                    value={password}
                  />

                  <View style={styles.options}>
                    <Checkbox
                      checked={rememberMe}
                      label="Remember Me"
                      onChange={setRememberMe}
                    />
                  </View>

                  {formError ? (
                    <View
                      accessibilityLiveRegion="polite"
                      accessibilityRole="alert"
                      style={styles.formError}
                    >
                      <Ionicons
                        color={colors.danger}
                        name="alert-circle-outline"
                        size={16}
                      />
                      <Text style={styles.formErrorText}>{formError}</Text>
                    </View>
                  ) : null}

                  <GoldButton
                    icon="arrow-forward"
                    label={loading ? 'Signing In' : 'Sign In'}
                    loading={loading}
                    onPress={handleSignIn}
                  />

                  <View style={styles.secureNote}>
                    <Ionicons
                      color={colors.goldSoft}
                      name="shield-checkmark"
                      size={13}
                    />
                    <Text style={styles.secureNoteText}>
                      Authorized Personnel Only
                    </Text>
                  </View>
                </View>
              </GlassCard>

              <View style={styles.stats}>
                <StatStrip stats={loginStats} />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlowBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xxl,
    paddingTop: spacing.md,
  },
  content: {
    alignSelf: 'center',
    maxWidth: sizes.maxContentWidth,
    width: '100%',
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  adminPill: {
    alignItems: 'center',
    backgroundColor: colors.whiteGlow,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  adminDot: {
    backgroundColor: colors.goldSoft,
    borderRadius: 3,
    height: 5,
    width: 5,
  },
  adminPillText: {
    color: colors.textSecondary,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  hero: {
    marginTop: 30,
  },
  heroCompact: {
    marginTop: 22,
  },
  headline: {
    marginTop: 14,
  },
  title: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    includeFontPadding: false,
    letterSpacing: letterSpacings.display,
  },
  titleAccent: {
    color: colors.goldSoft,
  },
  heroCopy: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    maxWidth: 360,
  },
  card: {
    marginTop: 26,
  },
  cardLabel: {
    color: colors.goldSoft,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 10,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  cardTitle: {
    color: colors.textPrimary,
    fontFamily: fonts.display,
    fontSize: 44,
    includeFontPadding: false,
    letterSpacing: 0.6,
    lineHeight: 44,
    marginTop: 6,
    textTransform: 'uppercase',
  },
  cardCopy: {
    color: colors.textSecondary,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12.5,
    lineHeight: 19,
    marginTop: 8,
  },
  form: {
    gap: 14,
    marginTop: 22,
  },
  options: {
    marginTop: 2,
  },
  formError: {
    alignItems: 'flex-start',
    backgroundColor: colors.dangerBackground,
    borderColor: colors.dangerBorder,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  formErrorText: {
    color: colors.danger,
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    lineHeight: 17,
  },
  secureNote: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 2,
  },
  secureNoteText: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  stats: {
    marginTop: spacing.xxl,
  },
});