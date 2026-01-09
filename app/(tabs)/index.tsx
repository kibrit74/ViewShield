import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Persistence
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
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
  const [dndActive, setDndActive] = useState(false);
  const [dndRemaining, setDndRemaining] = useState<string | null>(null);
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

  // Real-time angle state
  const [angleData, setAngleData] = useState({ angle: 0, isProtected: false });

  useEffect(() => {
    const handleAngleUpdate = (data: { angle: number; isProtected: boolean }) => {
      setAngleData(data);
    };

    ViewShieldEngine.on('angleUpdate', handleAngleUpdate);

    return () => {
      ViewShieldEngine.off('angleUpdate', handleAngleUpdate);
    };
  }, []);

  // DND Mode listener and timer
  useEffect(() => {
    const updateDNDStatus = () => {
      const status = ViewShieldEngine.getDNDStatus();
      setDndActive(status.enabled);
      if (status.remainingMs && status.remainingMs > 0) {
        const mins = Math.ceil(status.remainingMs / 60000);
        setDndRemaining(`${mins} dk kaldı`);
      } else if (status.enabled) {
        setDndRemaining('Süresiz');
      } else {
        setDndRemaining(null);
      }
    };

    // Initial check
    updateDNDStatus();

    // Check every 30 seconds
    const interval = setInterval(updateDNDStatus, 30000);

    const handleDNDChange = () => updateDNDStatus();
    ViewShieldEngine.on('dndChange', handleDNDChange);

    return () => {
      clearInterval(interval);
      ViewShieldEngine.off('dndChange', handleDNDChange);
    };
  }, []);

  // DND Options Dialog
  const showDNDOptions = () => {
    if (dndActive) {
      // DND is active, ask to disable
      Alert.alert(
        `🔕 ${t('dndTitle')}`,
        t('dndDisable'),
        [
          { text: t('dndCancel'), style: 'cancel' },
          { text: t('dndActivate'), onPress: () => ViewShieldEngine.disableDND() },
        ]
      );
    } else {
      // Show duration options
      Alert.alert(
        `🔕 ${t('dndTitle')}`,
        t('dndEnable'),
        [
          { text: t('dndCancel'), style: 'cancel' },
          { text: t('dnd30min'), onPress: () => ViewShieldEngine.enableDND(30) },
          { text: t('dnd1hour'), onPress: () => ViewShieldEngine.enableDND(60) },
          { text: t('dndIndefinite'), onPress: () => ViewShieldEngine.enableDND(null) },
        ]
      );
    }
  };

  // Preset modes
  const [activePreset, setActivePreset] = useState<'metro' | 'office' | 'home' | null>(null);

  const presets = {
    metro: { name: 'Metro', icon: 'tram.fill' as const, sensitivity: 0.6, enabled: true, description: 'Sıkı koruma' },
    office: { name: 'Ofis', icon: 'briefcase.fill' as const, sensitivity: 0.75, enabled: true, description: 'Rahat mod' },
    home: { name: 'Ev', icon: 'house.fill' as const, sensitivity: 0, enabled: false, description: 'Koruma kapalı' },
  };

  const applyPreset = async (preset: 'metro' | 'office' | 'home') => {
    const config = presets[preset];
    setActivePreset(preset);

    // Apply sensitivity
    ViewShieldEngine.setSensitivity(config.sensitivity);
    await AsyncStorage.setItem('viewShield_sensitivity', config.sensitivity.toString());

    // Apply enabled state
    setIsEnabled(config.enabled);
    if (config.enabled) {
      ViewShieldEngine.start();
    } else {
      ViewShieldEngine.stop();
    }
    await AsyncStorage.setItem('viewShield_enabled', JSON.stringify(config.enabled));
    await AsyncStorage.setItem('viewShield_preset', preset);
  };

  // Load preset on mount
  useEffect(() => {
    const loadPreset = async () => {
      const savedPreset = await AsyncStorage.getItem('viewShield_preset');
      if (savedPreset && (savedPreset === 'metro' || savedPreset === 'office' || savedPreset === 'home')) {
        setActivePreset(savedPreset);
      }
    };
    loadPreset();
  }, []);

  // Get color based on angle
  const getAngleColor = (angle: number) => {
    if (angle < 15) return '#4ADE80'; // Green - safe
    if (angle < 25) return '#FBBF24'; // Yellow - warning
    return '#EF4444'; // Red - protected
  };

  // Header Component
  const StatusCard = () => (
    <LinearGradient
      colors={isEnabled ? ['#0f2027', '#203a43', '#2c5364'] : ['#333', '#444']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.statusCard}
    >
      <View style={styles.statusHeader}>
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

      {/* Real-time Angle Display */}
      {isEnabled && (
        <View style={styles.angleContainer}>
          <Text style={[styles.angleValue, { color: getAngleColor(angleData.angle) }]}>
            {angleData.angle}°
          </Text>
          <Text style={styles.angleLabel}>
            {angleData.isProtected ? '🛡️ Korumada' : '✅ Güvenli'}
          </Text>
        </View>
      )}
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <ThemedText type="title" style={styles.headerTitle}>ViewShield</ThemedText>
          <View style={styles.topBarActions}>
            {/* DND Button */}
            <TouchableOpacity
              style={[styles.dndBtn, dndActive && styles.dndBtnActive]}
              onPress={showDNDOptions}
            >
              <IconSymbol
                size={18}
                name={dndActive ? 'bell.slash.fill' : 'bell.fill'}
                color={dndActive ? '#DC2626' : '#666'}
              />
              {dndRemaining && <Text style={styles.dndText}>{dndRemaining}</Text>}
            </TouchableOpacity>
            {/* Settings Button */}
            <TouchableOpacity
              style={styles.settingsIcon}
              onPress={() => router.push('/settings' as any)}
            >
              <IconSymbol size={24} name="gearshape.fill" color="#555" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Status Dashboard */}
        <StatusCard />

        {/* Quick Presets */}
        <View style={styles.presetsContainer}>
          <ThemedText type="subtitle" style={styles.presetsTitle}>Hızlı Modlar</ThemedText>
          <View style={styles.presetsRow}>
            {(['metro', 'office', 'home'] as const).map((preset) => (
              <TouchableOpacity
                key={preset}
                style={[
                  styles.presetBtn,
                  activePreset === preset && styles.presetBtnActive,
                ]}
                onPress={() => applyPreset(preset)}
              >
                <View style={styles.presetIconContainer}>
                  <IconSymbol
                    size={28}
                    name={presets[preset].icon}
                    color={activePreset === preset ? '#007AFF' : '#666'}
                  />
                </View>
                <Text style={[
                  styles.presetName,
                  activePreset === preset && styles.presetTextActive,
                ]}>
                  {presets[preset].name}
                </Text>
                <Text style={[
                  styles.presetDesc,
                  activePreset === preset && styles.presetDescActive,
                ]}>
                  {presets[preset].description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Language Toggle */}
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

        {/* App List Header */}
        <View style={styles.listHeader}>
          <ThemedText type="subtitle">{t('protectApps')}</ThemedText>
        </View>

        {/* App List - Inline instead of FlatList */}
        {appsData.map((item) => (
          <View key={item.id} style={styles.cardItem}>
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
        ))}
      </ScrollView>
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
  angleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  angleValue: {
    fontSize: 48,
    fontWeight: 'bold',
    marginRight: 10,
  },
  angleLabel: {
    fontSize: 16,
    color: '#ccc',
  },
  presetsContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  presetsTitle: {
    marginBottom: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetBtn: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 15,
    marginHorizontal: 5,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetBtnActive: {
    backgroundColor: '#E8F4FD',
    borderColor: '#007AFF',
  },
  presetIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  presetName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  presetTextActive: {
    color: '#007AFF',
  },
  presetDesc: {
    fontSize: 10,
    color: '#888',
    marginTop: 3,
  },
  presetDescActive: {
    color: '#007AFF',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dndBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  dndBtnActive: {
    backgroundColor: '#FEE2E2',
  },
  dndIcon: {
    fontSize: 16,
  },
  dndText: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
  },
});
