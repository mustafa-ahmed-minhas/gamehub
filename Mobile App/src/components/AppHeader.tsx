import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '../navigation/tabs';
import type { LoginUser } from '../services/auth';
import { colors, fonts, gradients, radii, spacing } from '../theme';
import { BrandMark } from './BrandMark';

type AppHeaderProps = {
  user?: LoginUser | null;
  onSignOut?: () => void;
};

function ProfileRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons color={colors.goldSoft} name={icon} size={16} />
      </View>
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text numberOfLines={1} style={styles.detailValue}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function AppHeader({ user, onSignOut }: AppHeaderProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const horizontalPadding = width < 380 ? spacing.lg : spacing.xl;

  const name = user?.fullName ?? 'GameHub Admin';
  const role = user?.role ?? 'Administrator';
  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() || 'GA'
    : 'GA';

  const closeMenu = () => setMenuOpen(false);

  const handleSignOut = () => {
    setMenuOpen(false);
    onSignOut?.();
  };

  return (
    <>
      <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
        <BrandMark size={36} />

        <View style={styles.cluster}>
          <View style={styles.sessionPill}>
            <View style={styles.sessionDot} />
            <Text style={styles.sessionLabel}>Admin</Text>
          </View>

          <Pressable
            accessibilityLabel="Open profile menu"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={gradients.goldIcon}
              end={{ x: 1, y: 1 }}
              start={{ x: 0, y: 0 }}
              style={styles.avatar}
            >
              <Text style={styles.avatarText}>{initials}</Text>
            </LinearGradient>
            <View style={styles.onlineDot} />
          </Pressable>
        </View>
      </View>

      <Modal
        animationType="fade"
        onRequestClose={closeMenu}
        statusBarTranslucent
        transparent
        visible={menuOpen}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close profile menu"
            accessibilityRole="button"
            onPress={closeMenu}
            style={StyleSheet.absoluteFill}
          />

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, spacing.xl) },
            ]}
          >
            <View style={styles.handle} />

            <View style={styles.profileRow}>
              <LinearGradient
                colors={gradients.goldIcon}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.sheetAvatar}
              >
                <Text style={styles.sheetAvatarText}>{initials}</Text>
              </LinearGradient>
              <View style={styles.profileText}>
                <Text style={styles.profileName}>{name}</Text>
                <Text style={styles.profileRole}>{role} · GameHub Arena</Text>
              </View>
              <Pressable
                accessibilityLabel="Close profile menu"
                accessibilityRole="button"
                hitSlop={8}
                onPress={closeMenu}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.details}>
              {user?.fullName ? (
                <ProfileRow icon="person-outline" label="Full name" value={user.fullName} />
              ) : null}
              {user?.email ? (
                <ProfileRow icon="mail-outline" label="Email" value={user.email} />
              ) : null}
              {user?.role ? (
                <ProfileRow icon="shield-checkmark-outline" label="Role" value={user.role} />
              ) : null}
              {user ? (
                <ProfileRow icon="id-card-outline" label="Account ID" value={`#${user.id}`} />
              ) : null}
            </View>

            {onSignOut ? (
              <Pressable
                accessibilityLabel="Sign out of preview"
                accessibilityRole="button"
                onPress={handleSignOut}
                style={({ pressed }) => [
                  styles.signOut,
                  pressed && styles.signOutPressed,
                ]}
              >
                <Ionicons name="log-out-outline" size={17} color={colors.danger} />
                <Text style={styles.signOutLabel}>Sign Out</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomColor: 'rgba(214, 169, 80, 0.16)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
  },
  cluster: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sessionPill: {
    alignItems: 'center',
    backgroundColor: colors.headerPill,
    borderColor: colors.lineSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  sessionDot: {
    backgroundColor: colors.success,
    borderRadius: 3,
    height: 5,
    width: 5,
  },
  sessionLabel: {
    color: colors.textSecondary,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 8.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  avatarButton: {
    borderRadius: 19,
  },
  avatar: {
    alignItems: 'center',
    borderColor: 'rgba(255, 224, 160, 0.6)',
    borderRadius: 19,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  avatarText: {
    color: colors.onGold,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
  },
  onlineDot: {
    backgroundColor: colors.success,
    borderColor: colors.background,
    borderRadius: 5,
    borderWidth: 2,
    bottom: -1,
    height: 10,
    position: 'absolute',
    right: -1,
    width: 10,
  },
  pressed: {
    opacity: 0.85,
  },
  modalRoot: {
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#100E0A',
    borderColor: 'rgba(214, 169, 80, 0.28)',
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    borderTopWidth: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 2,
    height: 4,
    marginBottom: spacing.xl,
    width: 38,
  },
  profileRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  sheetAvatar: {
    alignItems: 'center',
    borderRadius: 27,
    height: 54,
    justifyContent: 'center',
    width: 54,
  },
  sheetAvatarText: {
    color: colors.onGold,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 17,
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 15,
  },
  profileRole: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    marginTop: 2,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: colors.whiteGlow,
    borderRadius: 15,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  details: {
    borderBottomColor: colors.lineSoft,
    borderBottomWidth: 1,
    borderTopColor: colors.lineSoft,
    borderTopWidth: 1,
    marginTop: spacing.lg,
  },
  detailRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: 12,
  },
  detailIcon: {
    alignItems: 'center',
    backgroundColor: colors.whiteGlow,
    borderColor: colors.lineSoft,
    borderRadius: 10,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemiBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  detailValue: {
    color: colors.textPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    marginTop: 2,
  },
  signOut: {
    alignItems: 'center',
    borderColor: colors.dangerBorder,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    height: 50,
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  signOutPressed: {
    backgroundColor: colors.dangerBackground,
  },
  signOutLabel: {
    color: colors.danger,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 12.5,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
