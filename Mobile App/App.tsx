import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppShell } from './src/navigation/AppShell';
import { AdminLoginScreen } from './src/screens/AdminLoginScreen';
import type { LoginUser } from './src/services/auth';
import { clearAccessToken } from './src/services/session';
import { colors } from './src/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BebasNeue_400Regular,
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });
  const ready = fontsLoaded || Boolean(fontError);
  const [inAdminArea, setInAdminArea] = useState(false);
  const [user, setUser] = useState<LoginUser | null>(null);

  const handleSignIn = (signedInUser: LoginUser) => {
    setUser(signedInUser);
    setInAdminArea(true);
  };

  const handleSignOut = () => {
    void clearAccessToken().catch(() => undefined);
    setUser(null);
    setInAdminArea(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {ready ? (
        inAdminArea ? (
          <AppShell onSignOut={handleSignOut} user={user} />
        ) : (
          <AdminLoginScreen onSignIn={handleSignIn} />
        )
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.gold} size="small" />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
});