import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Persistence
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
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

import { useTheme } from '../../hooks/use-theme';

export default function HomeScreen() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [protectedApps, setProtectedApps] = useState<string[]>([]);
  const [dndActive, setDndActive] = useState(false);
  const [dndRemaining, setDndRemaining] = useState<string | null>(null);
  const { setLanguage, t } = useLocalization();
  const { colors } = useTheme();
  const router = useRouter();

  // Presets & Angle Data
  const [angleData, setAngleData] = useState({ angle: 0 });
  const [activePreset, setActivePreset] = useState<'metro' | 'office' | 'home'>('metro');

  const presets = {
    metro: { name: 'Metro', icon: 'tram.fill' },
    office: { name: 'Ofis', icon: 'briefcase.fill' },
    home: { name: 'Ev', icon: 'house.fill' },
  } as const;

  const applyPreset = (preset: 'metro' | 'office' | 'home') => {
    setActivePreset(preset);
    // Here you would also call ViewShieldEngine to update sensitivity/protection mode
  };

  const getAngleColor = (angle: number) => {
    return angle > 45 ? '#FF3B30' : '#4ADE80';
  };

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

    // Listen for Engine Updates
    const handleAngleUpdate = (data: any) => {
      setAngleData(data);
    };

    ViewShieldEngine.on('angleUpdate', handleAngleUpdate);

    return () => {
      ViewShieldEngine.off('angleUpdate', handleAngleUpdate);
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

  // Statistics State
  const [gunlukIstatistik, setGunlukIstatistik] = useState({
    engellenme: 12,
    korumaSuresi: '2s 15dk',
    enCokKorunan: 'Instagram'
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header Section */}
        <View style={styles.topBar}>
          <View>
            <ThemedText type="title" style={styles.headerTitle}>ViewShield</ThemedText>
            <ThemedText style={styles.headerSubtitle}>Gizlilik Asistanı</ThemedText>
          </View>
          <TouchableOpacity
            style={[styles.settingsBtn, { backgroundColor: colors.card }]}
            onPress={() => router.push('/settings' as any)}
          >
            <IconSymbol size={24} name="gearshape.fill" color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Durum Kartı (User Design + Functionality) */}
        <LinearGradient
          colors={isEnabled ? ['#0f2027', '#203a43', '#2c5364'] : ['#1a1a1a', '#2a2a2a']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.durumKart}
        >
          <View style={styles.durumHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <IconSymbol name={isEnabled ? 'shield.fill' : 'shield.slash.fill'} size={32} color={isEnabled ? '#4ADE80' : '#666'} />
              <View>
                <Text style={styles.durumBaslik}>Sistem {isEnabled ? 'Devrede' : 'Beklemede'}</Text>
                <Text style={{ color: '#aaa', fontSize: 12 }}>{isEnabled ? 'Tam koruma aktif' : 'Etkinleştirmek için dokunun'}</Text>
              </View>
            </View>
            <Switch
              trackColor={{ false: "#444", true: "#4ADE80" }}
              thumbColor={"#fff"}
              onValueChange={toggleSwitch}
              value={isEnabled}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.durumFooter}>
            <View>
              <Text style={styles.korumaBilgi}>{protectedApps.length} uygulama korunuyor</Text>
              <Text style={styles.hassasiyetBilgi}>Hassasiyet: {
                activePreset === 'metro' ? 'Yüksek (Metro)' :
                  activePreset === 'office' ? 'Orta (Ofis)' :
                    activePreset === 'home' ? 'Düşük (Ev)' : 'Normal'
              }</Text>
            </View>
            {isEnabled && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* AI Context Badge */}
                {(angleData as any).aiContext && (angleData as any).aiContext !== 'UNKNOWN' && (
                  <View style={[styles.angleBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={[styles.angleText, { fontSize: 12 }]}>
                      {(angleData as any).aiContext === 'WALKING' ? '🚶 Yürüyor' :
                        (angleData as any).aiContext === 'TABLE' ? '🛑 Masada' :
                          (angleData as any).aiContext === 'HOLDING' ? '📱 Elde' :
                            (angleData as any).aiContext === 'TRANSPORT' ? '🚌 Taşıt' :
                              (angleData as any).aiContext === 'POCKET' ? '🦘 Cepte' :
                                (angleData as any).aiContext === 'BED' ? '🛌 Yatak' :
                                  (angleData as any).aiContext === 'SNATCH' ? '🚨 KAPKAÇ!' : ''}
                    </Text>
                  </View>
                )}
                {/* Angle Badge */}
                <View style={styles.angleBadge}>
                  <Text style={[styles.angleText, { color: getAngleColor(angleData.angle) }]}>{angleData.angle}°</Text>
                </View>
              </View>
            )}
          </View>
        </LinearGradient>

        {/* Bugünkü İstatistikler */}
        <View style={[styles.istatistikKart, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.kartBaslik, { color: colors.text }]}>📊 Bugün</Text>

          <View style={styles.istatistikRowContainer}>
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger}>{gunlukIstatistik.engellenme}</Text>
              <Text style={styles.istatistikLabel}>Engelleme</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger}>{gunlukIstatistik.korumaSuresi}</Text>
              <Text style={styles.istatistikLabel}>Aktif Süre</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger} numberOfLines={1}>{gunlukIstatistik.enCokKorunan}</Text>
              <Text style={styles.istatistikLabel}>Favori</Text>
            </View>
          </View>
        </View>

        {/* Hızlı Erişim Butonları */}
        <View style={styles.hizliErisim}>
          <TouchableOpacity style={[styles.hizliButon, { backgroundColor: colors.card }]} onPress={() => router.push('/settings' as any)}>
            <Text style={styles.hizliButonIcon}>⚙️</Text>
            <Text style={[styles.hizliButonYazi, { color: colors.text }]}>Ayarlar</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.hizliButon, { backgroundColor: colors.card }]} onPress={() => { /* Scroll to apps */ }}>
            <Text style={styles.hizliButonIcon}>📱</Text>
            <Text style={[styles.hizliButonYazi, { color: colors.text }]}>Uygulamalar</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.hizliButon, { backgroundColor: colors.card }]} onPress={() => router.push('/settings' as any)}>
            <Text style={styles.hizliButonIcon}>🎨</Text>
            <Text style={[styles.hizliButonYazi, { color: colors.text }]}>Tema</Text>
          </TouchableOpacity>
        </View>

        {/* Hızlı Modlar (Presets) */}
        <View style={styles.presetsContainer}>
          <ThemedText type="subtitle" style={styles.presetsTitle}>Mod Seçimi</ThemedText>
          <View style={styles.presetsRow}>
            {(['metro', 'office', 'home'] as const).map((preset) => (
              <TouchableOpacity
                key={preset}
                style={[
                  styles.presetBtn,
                  activePreset === preset && styles.presetBtnActive,
                  { backgroundColor: activePreset === preset ? '#E8F4FD' : colors.card, borderColor: colors.border }
                ]}
                onPress={() => applyPreset(preset)}
              >
                <IconSymbol
                  size={24}
                  name={presets[preset].icon}
                  color={activePreset === preset ? '#007AFF' : '#666'}
                />
                <Text style={[
                  styles.presetName,
                  activePreset === preset && styles.presetTextActive,
                  { color: activePreset === preset ? '#007AFF' : colors.text }
                ]}>
                  {presets[preset].name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* App List */}
        <View style={styles.listHeader}>
          <ThemedText type="subtitle">{t('protectApps')}</ThemedText>
        </View>
        {appsData.map((item) => (
          <View key={item.id} style={[styles.cardItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.appIconPlaceholder}>
              <Text style={styles.appIconText}>{item.name[0]}</Text>
            </View>
            <View style={styles.appInfo}>
              <ThemedText type="defaultSemiBold">{t(item.translationKey as any)}</ThemedText>
              {item.route && (
                <View style={styles.simulationBadge}>
                  <Text style={styles.simulationText}>TEST</Text>
                </View>
              )}
            </View>
            <View style={styles.actions}>
              {item.route && (
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => router.push(item.route as any)}
                >
                  <IconSymbol name="play.fill" size={14} color="#007AFF" />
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
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: -4,
  },
  settingsBtn: {
    padding: 10,
    borderRadius: 14,
  },
  // Durum Kartı Styles
  durumKart: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#4ADE80",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  durumHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  durumBaslik: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 10,
  },
  durumFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  korumaBilgi: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  hassasiyetBilgi: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 2,
  },
  angleBadge: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  angleText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  // İstatistik Kartı Styles
  istatistikKart: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
  },
  kartBaslik: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  istatistikRowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  istatistikItem: {
    flex: 1,
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#ddd',
  },
  istatistikDeger: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  istatistikLabel: {
    fontSize: 12,
    color: '#888',
  },
  // Hızlı Erişim
  hizliErisim: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 25,
  },
  hizliButon: {
    flex: 1,
    padding: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    // shadowColor: "#000",
    // shadowOpacity: 0.05,
    // shadowRadius: 5,
    // elevation: 2,
  },
  hizliButonIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  hizliButonYazi: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Presets & Others
  presetsContainer: {
    marginBottom: 25,
  },
  presetsTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: 'bold',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  presetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  presetBtnActive: {
    backgroundColor: '#E8F4FD',
    borderColor: '#007AFF',
  },
  presetName: {
    fontSize: 13,
    fontWeight: '600',
  },
  presetTextActive: {
    color: '#007AFF',
  },
  // App List
  listHeader: {
    marginBottom: 15,
  },
  cardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  appIconPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f0f2f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  appIconText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
  },
  appInfo: {
    flex: 1,
  },
  simulationBadge: {
    backgroundColor: '#FF9500',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  simulationText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionBtn: {
    padding: 8,
    backgroundColor: '#E8F4FD',
    borderRadius: 8,
  },
});
