
import { Platform, StyleSheet, Switch, FlatList, View, Button } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';
import { useLocalization } from '../../hooks/use-localization.tsx';

// Mock data for apps. In a real app, you'd use a native module to get installed apps.
const APPS = [
  { id: '1', name: 'Banking App' },
  { id: '2', name: 'WhatsApp' },
  { id: '3', name: 'Photos' },
  { id: '4', name: 'Instagram' },
  { id: '5', name: 'Tinder' },
];

export default function HomeScreen() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [protectedApps, setProtectedApps] = useState<string[]>([]);
  const { setLanguage } = useLocalization();

  useEffect(() => {
    ViewShieldEngine.start();

    return () => {
      ViewShieldEngine.stop();
    };
  }, []);

  const toggleSwitch = () => {
      setIsEnabled(previousState => !previousState)
  }

  const toggleAppProtection = (appName: string) => {
    setProtectedApps(currentApps => {
      if (currentApps.includes(appName)) {
        return currentApps.filter(name => name !== appName);
      } else {
        return [...currentApps, appName];
      }
    });
  };

  const renderAppItem = ({ item }: { item: { id: string, name: string } }) => (
    <ThemedView style={styles.appItemContainer}>
      <ThemedText>{item.name}</ThemedText>
      <Switch
        onValueChange={() => toggleAppProtection(item.name)}
        value={protectedApps.includes(item.name)}
      />
    </ThemedView>
  );

  return (
    <ThemedView style={styles.container}>
      <View style={styles.languageButtons}>
        <Button title="English" onPress={() => setLanguage('en')} />
        <Button title="Türkçe" onPress={() => setLanguage('tr')} />
      </View>
      <ThemedText type="title" style={styles.title}>ViewShield</ThemedText>
      
      <ThemedView style={styles.masterSwitchContainer}>
        <ThemedText type="subtitle">Enable Privacy Protection</ThemedText>
        <Switch
          onValueChange={toggleSwitch}
          value={isEnabled}
        />
      </ThemedView>

      <ThemedText type="subtitle" style={styles.sectionTitle}>Protect Apps</ThemedText>
      <FlatList
        data={APPS}
        renderItem={renderAppItem}
        keyExtractor={item => item.id}
        style={styles.appList}
      />

      <Link href="/settings" style={styles.settingsButton}>
        <ThemedText style={styles.settingsButtonText}>Settings</ThemedText>
      </Link>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 60, // Add padding for status bar
  },
  languageButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  masterSwitchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  sectionTitle: {
    marginBottom: 10,
  },
  appList: {
    flex: 1, // Allow list to take remaining space
  },
  appItemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  settingsButton: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    alignItems: 'center',
  },
  settingsButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
