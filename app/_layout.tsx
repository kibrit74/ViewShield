
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import PrivacyOverlay from '../components/PrivacyOverlay';
import { useColorScheme } from '../hooks/use-color-scheme';
import { LocalizationProvider } from '../hooks/use-localization';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <LocalizationProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          <Stack.Screen name="simulation/whatsapp" options={{ headerShown: false }} />
          <Stack.Screen name="simulation/banking" options={{ headerShown: false }} />
        </Stack>
        <StatusBar style="auto" />
        <PrivacyOverlay />
      </ThemeProvider>
    </LocalizationProvider>
  );
}
