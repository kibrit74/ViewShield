
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import 'react-native-reanimated';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

import CamouflageOverlay from '../components/CamouflageOverlay';
import ErrorBoundary from '../components/ErrorBoundary';
import OnboardingScreen from '../components/Onboarding';
import PrivacyOverlay from '../components/PrivacyOverlay';
import { useColorScheme } from '../hooks/use-color-scheme';
import { LocalizationProvider } from '../hooks/use-localization';
import { ThemeProvider, useTheme } from '../hooks/use-theme';
import ViewShieldEngine from '../src/services/ViewShieldEngine';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AppContent() {
  const colorScheme = useColorScheme();
  const { theme } = useTheme();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        console.log('[DEBUG] RootLayout: Starting onboarding check...');
        // 1.5 saniye içinde yanıt gelmezse varsayılan olarak aç
        const timeoutPromise = new Promise(resolve => setTimeout(() => resolve('TIMEOUT'), 1500));
        const storagePromise = AsyncStorage.getItem('viewShield_onboarding_complete');

        const result = await Promise.race([storagePromise, timeoutPromise]);

        if (result === 'TIMEOUT') {
          console.log('[DEBUG] RootLayout: Storage check timed out, skipping onboarding');
          setShowOnboarding(false);
        } else {
          console.log('[DEBUG] RootLayout: Storage check result:', result);
          setShowOnboarding(result !== 'true');
        }

        // Load face tracking preference (non-blocking)
        AsyncStorage.getItem('viewShield_faceTracking').then(val => {
          setFaceTrackingEnabled(val === 'true');
        });

      } catch (e) {
        console.error('[DEBUG] RootLayout error:', e);
        setShowOnboarding(false);
      }
    };
    checkOnboarding();
  }, []);

  // Callback when face detection status changes
  const handleFaceDetection = useCallback((hasFace: boolean) => {
    // console.log(`[ViewShield-Face] Face Detected: ${hasFace}`); // Log at high frequency might be spam, but user wants it.
    // Let's log only on change? No, useCallback dependencies are default.
    // FaceTracker likely calls this often. Let's start with a log.
    console.log(`[ViewShield-Face] Face State Changed: ${hasFace ? 'DETECTED' : 'LOST'}`);
    ViewShieldEngine.setFaceDetected(hasFace);
  }, []);

  // Update engine when toggle changes
  useEffect(() => {
    ViewShieldEngine.setFaceTrackingEnabled(faceTrackingEnabled);
  }, [faceTrackingEnabled]);

  // Loading state
  if (showOnboarding === null) {
    console.log('[DEBUG] RootLayout: Waiting for onboarding check...');
    return null;
  }

  // Show onboarding if not completed
  if (showOnboarding) {
    return <OnboardingScreen onComplete={() => setShowOnboarding(false)} />;
  }

  return (
    <NavigationThemeProvider value={theme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="simulation/whatsapp" options={{ headerShown: false }} />
        <Stack.Screen name="simulation/banking" options={{ headerShown: false }} />
        <Stack.Screen name="simulation/privacy-test" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <PrivacyOverlay />
      <CamouflageOverlay />
      {/* FaceTracker geçici olarak devre dışı - expo-face-detector SDK 52'de deprecated
          TODO: react-native-vision-camera ile yeniden implement edilecek */}
      {/* <FaceTracker
        enabled={faceTrackingEnabled}
        onFaceDetected={handleFaceDetection}
      /> */}
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    ...MaterialIcons.font,
  });

  // Safety timeout: Force hide splash screen after 5 seconds
  useEffect(() => {
    const timer = setTimeout(async () => {
      console.log('[DEBUG] RootLayout: 5s timeout reached, forcing Splash Screen hide.');
      try {
        await SplashScreen.hideAsync();
      } catch (e) {
        console.warn('[DEBUG] Failed to hide splash screen:', e);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    console.log('[DEBUG] RootLayout fonts loaded:', loaded);
    if (loaded) {
      SplashScreen.hideAsync().catch(e => console.warn('[DEBUG] Error hiding splash:', e));
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ErrorBoundary>
      <LocalizationProvider>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </LocalizationProvider>
    </ErrorBoundary>
  );
}
