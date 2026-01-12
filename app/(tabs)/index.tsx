import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Persistence
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useLocalization } from '../../hooks/use-localization';
import OverlayModule from '../../modules/overlay';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

// Mock data for apps. In a real app, you'd use a native module to get installed apps.



import FaceTracker from '../../components/FaceTracker';
import { SecureNotification } from '../../components/SecureNotification';
import { useTheme } from '../../hooks/use-theme';

export default function HomeScreen() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [protectedApps, setProtectedApps] = useState<string[]>([]);
  const [dndActive, setDndActive] = useState(false);

  const [dndRemaining, setDndRemaining] = useState<string | null>(null);
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false);
  const { setLanguage, t } = useLocalization();
  const { colors } = useTheme();
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS === 'android') {
      const checkPerms = async () => {
        const hasOverlayPermission = await OverlayModule.checkPermission();
        const hasUsagePermission = ViewShieldEngine.hasUsagePermission();

        if (!hasOverlayPermission) {
          Alert.alert(
            "⚠️ Kritik İzin Eksik",
            "ViewShield'ın WhatsApp, Instagram gibi uygulamaların üzerinde çalışabilmesi için 'Diğer Uygulamaların Üzerinde Göster' izni ŞARTTIR.\n\nLütfen şimdi 'Ayarları Aç' diyerek ViewShield'ı bulup bu izni verin.",
            [
              { text: "Daha Sonra", style: 'cancel' },
              { text: "Ayarları Aç (Zorunlu)", onPress: () => OverlayModule.requestPermission() }
            ]
          );
        } else if (!hasUsagePermission) {
          Alert.alert(
            "⚠️ Erişim İzni Gerekli",
            "Hangi uygulamanın açık olduğunu anlamamız ve korumayı devreye sokmamız için 'Kullanım Verilerine Erişim' izni gereklidir.\n\nLütfen listeden ViewShield'ı bulup izni verin.",
            [
              { text: "Daha Sonra", style: 'cancel' },
              { text: "Ayarları Aç", onPress: () => ViewShieldEngine.requestUsagePermission() }
            ]
          );
        }
      };

      checkPerms();

      // Re-check when app comes to foreground
      const subscription = AppState.addEventListener('change', nextAppState => {
        if (nextAppState === 'active') {
          checkPerms();
        }
      });

      return () => {
        subscription.remove();
      };
    }
  }, []);

  const handleFaceDetected = (hasFace: boolean) => {
    // Directly update engine state
    ViewShieldEngine.setHasFace(hasFace);
  };

  // Presets & Angle Data
  const [angleData, setAngleData] = useState({ angle: 0 });
  const [activePreset, setActivePreset] = useState<'metro' | 'office' | 'home'>('metro');
  const [showNotification, setShowNotification] = useState(false);

  // Preset Configurations
  // Tuned for user preference (0.8, 0.55, 0.35)
  const presets = {
    metro: {
      name: t('presetMetro'),
      icon: 'train.side.front.car',
      sensitivity: 0.80, // User requested: 80 (was 2.0)
      mode: 'full',
      desc: t('presetMetroDesc')
    },
    office: {
      name: t('presetOffice'),
      icon: 'briefcase',
      sensitivity: 0.55, // User requested: 55 (was 1.0)
      mode: 'directional',
      desc: t('presetOfficeDesc')
    },
    home: {
      name: t('presetHome'),
      icon: 'house',
      sensitivity: 0.35, // User requested: 35 (was 0.4)
      mode: 'directional',
      desc: t('presetHomeDesc')
    }
  };

  const applyPreset = async (preset: 'metro' | 'office' | 'home') => {
    // ... code remains same but uses new values above
    const config = presets[preset];
    setActivePreset(preset);

    // Update Engine
    ViewShieldEngine.setSensitivity(config.sensitivity);
    // ViewShieldEngine.setProtectionMode(config.mode as any); 

    // Haptic Feedback
    import('expo-haptics').then(Haptics => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    });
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
        const storedFace = await AsyncStorage.getItem('viewShield_faceTracking'); // Load setting locally too

        if (storedFace === 'true') setFaceTrackingEnabled(true);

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
              <Text style={styles.korumaBilgi}>{protectedApps.length} {t('appsProtected')}</Text>
              <Text style={styles.hassasiyetBilgi}>{t('sensitivity')}: {
                activePreset === 'metro' ? `${t('presetMetro')} (${t('moreSensitive')})` :
                  activePreset === 'office' ? `${t('presetOffice')} (Normal)` :
                    activePreset === 'home' ? `${t('presetHome')} (${t('lessSensitive')})` : 'Normal'
              }</Text>
            </View>
          </View>
        </LinearGradient>

        // ...

        {/* Invisible Face Tracker */}
        <FaceTracker enabled={faceTrackingEnabled} onFaceDetected={handleFaceDetected} />

        {/* Bugünkü İstatistikler */}
        <View style={[styles.istatistikKart, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.kartBaslik, { color: colors.text }]}>📊 {t('todayStats')}</Text>

          <View style={styles.istatistikRowContainer}>
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger}>{gunlukIstatistik.engellenme}</Text>
              <Text style={styles.istatistikLabel}>{t('blockCount')}</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger}>{gunlukIstatistik.korumaSuresi}</Text>
              <Text style={styles.istatistikLabel}>{t('activeTime')}</Text>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.istatistikItem}>
              <Text style={styles.istatistikDeger} numberOfLines={1}>{gunlukIstatistik.enCokKorunan}</Text>
              <Text style={styles.istatistikLabel}>{t('favoriteApp')}</Text>
            </View>
          </View>
        </View>

        {/* Hızlı Erişim Butonları */}
        <View style={styles.presetsContainer}>
          <ThemedText type="subtitle" style={styles.presetsTitle}>{t('quickAccess')}</ThemedText>
          <View style={styles.presetsRow}>
            <TouchableOpacity style={[styles.presetBtn, { backgroundColor: colors.card }]} onPress={() => router.push('/settings' as any)}>
              <IconSymbol size={24} name="gearshape.fill" color={colors.text} />
              <Text style={[styles.presetName, { color: colors.text }]}>{t('settings')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.presetBtn, { backgroundColor: colors.card }]} onPress={() => router.push('/protection-list' as any)}>
              <IconSymbol size={24} name="shield.lefthalf.filled" color={colors.text} />
              <Text style={[styles.presetName, { color: colors.text }]}>{t('protectApps')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Hızlı Modlar (Presets) */}
        <View style={styles.presetsContainer}>
          <ThemedText type="subtitle" style={styles.presetsTitle}>{t('presetSelection')}</ThemedText>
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
                  name={presets[preset].icon as any}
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
        {/* Simulation / Test Zone */}
        {/* Simulation / Test Zone - HIDDEN FOR REAL APP
        <View style={styles.presetsContainer}>
          <ThemedText type="subtitle" style={styles.presetsTitle}>{t('testSimulations')}</ThemedText>
          <Text style={{ color: '#888', fontSize: 12, marginBottom: 10 }}>{t('testSimDesc')}</Text>
          <View style={styles.presetsRow}>
            <TouchableOpacity
              style={[styles.presetBtn, { backgroundColor: '#25D366', borderColor: '#25D366' }]}
              onPress={() => router.push('/simulation/whatsapp' as any)}
            >
              <IconSymbol size={24} name="message.fill" color="#fff" />
              <Text style={[styles.presetName, { color: '#fff' }]}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.presetBtn, { backgroundColor: '#007AFF', borderColor: '#007AFF' }]}
              onPress={() => router.push('/simulation/banking' as any)}
            >
              <IconSymbol size={24} name="creditcard.fill" color="#fff" />
              <Text style={[styles.presetName, { color: '#fff' }]}>Bankacılık</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#F2F2F7', borderWidth: 1, borderColor: '#ccc', flexDirection: 'row', alignItems: 'center', gap: 8 }]}
              onPress={() => {
                setShowNotification(true);
                setTimeout(() => setShowNotification(false), 8000); // Auto hide after 8s
              }}
            >
              <IconSymbol size={20} name="bell.fill" color="#666" />
              <Text style={{ color: '#333', fontSize: 13, fontWeight: '600' }}>{t('notificationTestBtn')}</Text>
            </TouchableOpacity>
          </View>
        </View>
        */}

        {/* Secure Notification UI */}
        <SecureNotification
          visible={showNotification}
          title="Banka Onay Kodu"
          message="Giriş için onay kodunuz: 123456. Lütfen kimseyle paylaşmayınız."
          onClose={() => setShowNotification(false)}
        />

        {/* Protected Apps Usage Summary */}
        <View style={styles.listHeader}>
          <ThemedText type="subtitle">{t('protectApps') || 'Korunan Uygulamalar'}</ThemedText>
        </View>
        <TouchableOpacity
          style={[styles.cardItem, { backgroundColor: colors.card, borderColor: colors.border, justifyContent: 'space-between' }]}
          onPress={() => router.push('/protection-list' as any)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[styles.appIconPlaceholder, { backgroundColor: colors.tint + '20' }]}>
              <IconSymbol name="shield.fill" size={24} color={colors.tint} />
            </View>
            <View>
              <ThemedText type="defaultSemiBold">Uygulama Listesi Yönetimi</ThemedText>
              <ThemedText style={{ color: '#888', fontSize: 12 }}>
                {protectedApps.length > 0
                  ? `${protectedApps.length} uygulama takip ediliyor.`
                  : 'Henüz uygulama eklenmedi.'}
              </ThemedText>
            </View>
          </View>
          <IconSymbol name="chevron.right" size={20} color="#ccc" />
        </TouchableOpacity>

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
