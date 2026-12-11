import '../global.css';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import colors from '@/lib/colors.json';
import { RProvider } from '@/lib/r';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Poppins-Regular': require('../assets/fonts/Poppins-Regular.ttf'),
    'Poppins-SemiBold': require('../assets/fonts/Poppins-SemiBold.ttf'),
    'Poppins-Bold': require('../assets/fonts/Poppins-Bold.ttf'),
  });
  const { data: session, isPending } = authClient.useSession();
  const ready = fontsLoaded && !isPending;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  const signedIn = Boolean(session);
  return (
    <RProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerTintColor: colors.teal,
        headerTitleStyle: { fontFamily: 'Poppins-SemiBold', color: colors.ink },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.paper },
        contentStyle: { backgroundColor: colors.paper },
      }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="materi/[slug]" options={{ title: '' }} />
          <Stack.Screen name="forum/[id]" options={{ title: 'Postingan' }} />
          <Stack.Screen name="forum/baru" options={{ title: 'Tulis postingan' }} />
          <Stack.Screen name="profil" options={{ title: 'Profil' }} />
          <Stack.Screen name="pengguna/[id]" options={{ title: '' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="masuk" options={{ headerShown: false }} />
          <Stack.Screen name="daftar" options={{ title: 'Daftar' }} />
          <Stack.Screen name="lupa-password" options={{ title: 'Lupa password' }} />
        </Stack.Protected>
      </Stack>
    </RProvider>
  );
}
