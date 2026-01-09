
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import 'react-native-reanimated';

// import FaceTracker from '../components/FaceTracker';
import OnboardingScreen from '../components/Onboarding';
import PrivacyOverlay from '../components/PrivacyOverlay';
import { useColorScheme } from '../hooks/use-color-scheme';
import { LocalizationProvider } from '../hooks/use-localization';
import PrivacyFilter from '../src/services/PrivacyFilter';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const completed = await AsyncStorage.getItem('viewShield_onboarding_complete');
        setShowOnboarding(completed !== 'true');

        // Load face tracking preference
        const faceTracking = await AsyncStorage.getItem('viewShield_faceTracking');
        setFaceTrackingEnabled(faceTracking === 'true');
      } catch (e) {
        setShowOnboarding(false);
      }
    };
    checkOnboarding();
  }, []);

  // Callback when face detection status changes
  const handleFaceDetection = useCallback((hasFace: boolean) => {
    if (!hasFace) {
      // No face looking at screen = Trigger protection
      PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
    }
    // When face is detected, normal tilt-based logic will take over
  }, []);

  // Loading state
  if (showOnboarding === null) {
    return null;
  }

  // Show onboarding if not completed
  if (showOnboarding) {
    return (
      <LocalizationProvider>
        <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
      </LocalizationProvider>
    );
  }

  return (
    <LocalizationProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="simulation/whatsapp" options={{ headerShown: false }} />
          <Stack.Screen name="simulation/banking" options={{ headerShown: false }} />
        </Stack>
        <StatusBar style="auto" />
        <PrivacyOverlay />
        {/* <FaceTracker
          enabled={faceTrackingEnabled}
          onFaceDetected={handleFaceDetection}
        /> */}
      </ThemeProvider>
    </LocalizationProvider>
  );
}
