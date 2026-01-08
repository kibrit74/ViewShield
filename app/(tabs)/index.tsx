import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Persistence
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useLocalization } from '../../hooks/use-localization';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

// Mock data for apps. In a real app, you'd use a native module to get installed apps.
const APPS = [
  { id: '1', name: 'Banking App', route: '/simulation/banking' },
  { id: '2', name: 'WhatsApp', route: '/simulation/whatsapp' },
  { id: '3', name: 'Photos' },
  { id: '4', name: 'Instagram' },
  { id: '5', name: 'Tinder' },
];

export default function HomeScreen() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [protectedApps, setProtectedApps] = useState<string[]>([]);
  const { setLanguage, t } = useLocalization();
  const router = useRouter();

  // Load Settings on Mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const storedEnabled = await AsyncStorage.getItem('viewShield_enabled');
        const storedApps = await AsyncStorage.getItem('viewShield_apps');

        if (storedEnabled !== null) {
          const enabled = JSON.parse(storedEnabled);
          setIsEnabled(enabled);
          if (enabled) ViewShieldEngine.start();
        }

        if (storedApps !== null) {
          setProtectedApps(JSON.parse(storedApps));
        }
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    };
    loadSettings();

    return () => {
      // Don't stop engine on unmount, as we want it running in background/navigation
    };
  }, []);

  const toggleSwitch = async () => {
    const newState = !isEnabled;
    setIsEnabled(newState);

    if (newState) {
      ViewShieldEngine.start();
    } else {
      ViewShieldEngine.stop();
    }

    // Persist
    await AsyncStorage.setItem('viewShield_enabled', JSON.stringify(newState));
  }

  const toggleAppProtection = async (appName: string) => {
    let newApps;
    if (protectedApps.includes(appName)) {
      newApps = protectedApps.filter(name => name !== appName);
    } else {
      newApps = [...protectedApps, appName];
    }
    setProtectedApps(newApps);
    await AsyncStorage.setItem('viewShield_apps', JSON.stringify(newApps));
  };

  // Update APPS to use translation keys
  const appsData = APPS.map(app => ({
    ...app,
    translationKey: app.name.charAt(0).toLowerCase() + app.name.slice(1).replace(/\s/g, '') // bankingApp, whatsApp...
  }));

  // Header Component
  const StatusCard = () => (
    <LinearGradient
      colors={isEnabled ? ['#0f2027', '#203a43', '#2c5364'] : ['#333', '#444']} // Deep Blue/Teal for Active, Grey for Inactive
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.statusCard}
    >
      <View style={styles.statusHeader}>
        {/* Use a simple SF Symbol name usually available */}
        <IconSymbol
          size={40}
          name={isEnabled ? 'lock.fill' : 'lock.open.fill'}
          color={isEnabled ? '#4ADE80' : '#aaa'}
        />
        <View style={styles.statusTextContainer}>
          <Text style={styles.statusTitle}>
            {isEnabled ? 'ViewShield Aktif' : 'Koruma Kapalı'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isEnabled ? 'Ekranınız izlenemez durumda.' : 'Etkinleştirmek için dokunun.'}
          </Text>
        </View>
        <Switch
          trackColor={{ false: "#767577", true: "#4ADE80" }}
          thumbColor={"#f4f3f4"}
          style={{ transform: [{ scaleX: 1.0 }, { scaleY: 1.0 }] }}
          onValueChange={toggleSwitch}
          value={isEnabled}
        />
      </View>
    </LinearGradient>
  );

  const renderAppItem = ({ item }: { item: any }) => (
    <View style={styles.cardItem}>
      <View style={styles.appIconPlaceholder}>
        <Text style={styles.appIconText}>{item.name[0]}</Text>
      </View>

      <View style={styles.appInfo}>
        <ThemedText type="defaultSemiBold">{t(item.translationKey as any)}</ThemedText>
        {item.route && (
          <View style={styles.simulationBadge}>
            <IconSymbol size={10} name="play.fill" color="#fff" />
            <Text style={styles.simulationText}>Simülasyon</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {item.route && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={styles.actionBtnText}>TEST ET</Text>
          </TouchableOpacity>
        )}
        <Switch
          value={protectedApps.includes(item.name)}
          onValueChange={() => toggleAppProtection(item.name)}
          trackColor={{ false: "#eee", true: "#007AFF" }}
        />
      </View>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <ThemedText type="title" style={styles.headerTitle}>ViewShield</ThemedText>
        <TouchableOpacity
          style={styles.settingsIcon}
          onPress={() => router.push('/modal' as any)}
        >
          <IconSymbol size={24} name="gearshape.fill" color="#555" />
        </TouchableOpacity>
      </View>

      {/* Status Dashboard */}
      <StatusCard />

      {/* Language Toggle (Segmented Control Style) */}
      <View style={styles.langContainer}>
        <TouchableOpacity
          style={[styles.langBtn, { backgroundColor: t('home') !== 'Home' ? '#007AFF' : '#eee' }]}
          onPress={() => setLanguage('tr')}
        >
          <Text style={[styles.langText, { color: t('home') !== 'Home' ? '#fff' : '#000' }]}>TR</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langBtn, { backgroundColor: t('home') === 'Home' ? '#007AFF' : '#eee' }]}
          onPress={() => setLanguage('en')}
        >
          <Text style={[styles.langText, { color: t('home') === 'Home' ? '#fff' : '#000' }]}>EN</Text>
        </TouchableOpacity>
      </View>

      {/* App List */}
      <View style={styles.listHeader}>
        <ThemedText type="subtitle">{t('protectApps')}</ThemedText>
      </View>

      <FlatList
        data={appsData}
        renderItem={renderAppItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800', // Extra Bold
  },
  settingsIcon: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
  },
  statusCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusTextContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  statusTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusSubtitle: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 4,
  },
  langContainer: {
    flexDirection: 'row',
    backgroundColor: '#eee',
    borderRadius: 12,
    padding: 4,
    marginBottom: 25,
    alignSelf: 'flex-start',
  },
  langBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  langText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  listHeader: {
    marginBottom: 15,
  },
  listContent: {
    paddingBottom: 40,
  },
  cardItem: {
    backgroundColor: '#f9f9f9', // Light card background
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  appIconPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#e1e4e8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  appIconText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
  },
  appInfo: {
    flex: 1,
  },
  simulationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF9500', // Orange badge
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  simulationText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    marginRight: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#eef2ff',
    borderRadius: 8,
  },
  actionBtnText: {
    fontSize: 11,
    color: '#007AFF',
    fontWeight: 'bold',
  },
});
