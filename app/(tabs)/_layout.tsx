
import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native'

import { HapticTab } from '../../components/haptic-tab';
import { IconSymbol } from '../../components/ui/icon-symbol';
import { Colors } from '../../constants/theme';
import { useColorScheme } from '../../hooks/use-color-scheme';
import PrivacyOverlay from '../../components/PrivacyOverlay';
import { useLocalization } from '../../hooks/use-localization.tsx';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const safeColorScheme = colorScheme === 'dark' ? 'dark' : 'light';
  const { t } = useLocalization();

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[safeColorScheme].tint,
          headerShown: false,
          tabBarButton: HapticTab,
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: t('home'),
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
          }}
        />
        <Tabs.Screen
          name="explore"
          options={{
            title: t('explore'),
            tabBarIcon: ({ color }) => <IconSymbol size={28} name="paperplane.fill" color={color} />,
          }}
        />
      </Tabs>
      <PrivacyOverlay />
    </View>
  );
}
