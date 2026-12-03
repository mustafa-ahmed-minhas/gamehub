import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '../theme';
import { TABS, type TabKey } from '../navigation/tabs';

type BottomTabBarProps = {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
};

export function BottomTabBar({ activeTab, onChange }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      <View accessibilityRole="tablist" style={styles.row}>
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(tab.key)}
              style={styles.tab}
            >
              <View style={[styles.indicator, active && styles.indicatorActive]} />
              <Ionicons
                color={active ? colors.goldSoft : colors.textMuted}
                name={active ? tab.activeIcon : tab.icon}
                size={22}
              />
              <Text style={[styles.label, active && styles.labelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.tabBar,
    borderTopColor: 'rgba(214, 169, 80, 0.2)',
    borderTopWidth: 1,
    paddingTop: 9,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.55,
    shadowRadius: 20,
    elevation: 24,
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xs,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    paddingBottom: 2,
    paddingTop: 4,
  },
  indicator: {
    backgroundColor: 'transparent',
    borderRadius: 2,
    height: 3,
    marginBottom: 3,
    width: 20,
  },
  indicatorActive: {
    backgroundColor: colors.gold,
  },
  label: {
    color: colors.textMuted,
    fontFamily: fonts.bodyExtraBold,
    fontSize: 9.5,
    letterSpacing: 0.5,
  },
  labelActive: {
    color: colors.goldSoft,
  },
});
