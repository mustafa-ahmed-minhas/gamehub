import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../components/AppHeader';
import { BottomTabBar } from '../components/BottomTabBar';
import { GlowBackground } from '../components/GlowBackground';
import { BookingsScreen } from '../screens/BookingsScreen';
import { CrmScreen } from '../screens/CrmScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SalesScreen } from '../screens/SalesScreen';
import type { LoginUser } from '../services/auth';
import type { TabKey } from './tabs';

type AppShellProps = {
  onSignOut?: () => void;
  user?: LoginUser | null;
};

export function AppShell({ onSignOut, user }: AppShellProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');

  return (
    <GlowBackground>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <AppHeader onSignOut={onSignOut} user={user} />

        <View style={styles.body}>
          {activeTab === 'dashboard' ? <DashboardScreen /> : null}
          {activeTab === 'crm' ? <CrmScreen /> : null}
          {activeTab === 'sales' ? <SalesScreen /> : null}
          {activeTab === 'bookings' ? <BookingsScreen /> : null}
        </View>

        <BottomTabBar activeTab={activeTab} onChange={setActiveTab} />
      </SafeAreaView>
    </GlowBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
