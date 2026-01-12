import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { useLocalization } from '../hooks/use-localization';
import { useTheme } from '../hooks/use-theme';
import { CAMOUFLAGE_OPTIONS, ScheduleItem } from '../src/config';
import AppDetection from '../src/services/AppDetection';
import ViewShieldEngine from '../src/services/ViewShieldEngine';
import type { CamouflageType, PatternType, ProtectionMode, ProtectionStrategy, ShakeAction } from '../src/types';

export default function SettingsScreen() {
  const [sensitivity, setSensitivity] = useState(0.5);
  const [faceTracking, setFaceTracking] = useState(false);
  const [protectionStrategy, setProtectionStrategy] = useState<ProtectionStrategy>('hybrid');
  const [selectedPattern, setSelectedPattern] = useState<'lines' | 'noise' | 'text' | 'glitch'>('lines');
  const [protectionMode, setProtectionMode] = useState<ProtectionMode>('full');
  const [patternColor, setPatternColor] = useState('#000000');
  const [schedules, setSchedules] = useState<ScheduleItem[]>(ViewShieldEngine.getSchedules());
  const [shakeAction, setShakeAction] = useState<ShakeAction>(ViewShieldEngine.getShakeAction());
  const [camouflageType, setCamouflageType] = useState<CamouflageType>(ViewShieldEngine.getCamouflageType());
  const [wifiSafeMode, setWifiSafeMode] = useState(ViewShieldEngine.getWifiSafeMode());
  const [screenCaptureProtection, setScreenCaptureProtection] = useState(false); // Initial default, loaded async
  const [usagePermission, setUsagePermission] = useState(false);
  const [debugMode, setDebugMode] = useState(false);
  const router = useRouter();
  const { t, language, setLanguage } = useLocalization();
  const { themeMode, setThemeMode, colors } = useTheme();

  // Load saved settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedSensitivity = await AsyncStorage.getItem('viewShield_sensitivity');
        if (savedSensitivity !== null) {
          const value = parseFloat(savedSensitivity);
          setSensitivity(value);
          ViewShieldEngine.setSensitivity(value);
        }

        const savedFaceTracking = await AsyncStorage.getItem('viewShield_faceTracking');
        setFaceTracking(savedFaceTracking === 'true');

        const savedPattern = await AsyncStorage.getItem('viewShield_pattern');
        if (savedPattern) {
          const p = savedPattern as any;
          setSelectedPattern(p);
          ViewShieldEngine.setPattern(p);
        }

        const savedMode = await AsyncStorage.getItem('viewShield_protectionMode');
        if (savedMode) {
          const m = savedMode as ProtectionMode;
          setProtectionMode(m);
          ViewShieldEngine.setProtectionMode(m);
        }

        const savedColor = await AsyncStorage.getItem('viewShield_patternColor');
        if (savedColor) {
          setPatternColor(savedColor);
          ViewShieldEngine.setPatternColor(savedColor);
        }

        const savedSchedules = await AsyncStorage.getItem('viewShield_schedules');
        if (savedSchedules) {
          const parsed = JSON.parse(savedSchedules);
          setSchedules(parsed);
          ViewShieldEngine.setSchedules(parsed);
        }

        const savedWifiMode = await AsyncStorage.getItem('viewShield_wifiSafeMode');
        if (savedWifiMode) {
          const isEnabled = savedWifiMode === 'true';
          setWifiSafeMode(isEnabled);
          ViewShieldEngine.setWifiSafeMode(isEnabled);
        }

        const savedScreenCapture = await AsyncStorage.getItem('viewShield_screenCapture');
        if (savedScreenCapture) {
          const isEnabled = savedScreenCapture === 'true';
          setScreenCaptureProtection(isEnabled);
          ViewShieldEngine.setScreenCaptureProtection(isEnabled);
        }
      } catch (e) {
        // Fail silently
      }
    };
    loadSettings();
    checkPermission();
  }, []);

  const checkPermission = () => {
    setUsagePermission(AppDetection.hasPermission());
  };

  const handlePermissionRequest = () => {
    AppDetection.requestPermission();
    // Check again after a delay or on focus
    setTimeout(checkPermission, 2000);
  };

  const handleSensitivityChange = async (value: number) => {
    setSensitivity(value);
    ViewShieldEngine.setSensitivity(value);
    await AsyncStorage.setItem('viewShield_sensitivity', value.toString());
  };

  const handleFaceTrackingToggle = async (value: boolean) => {
    setFaceTracking(value);
    ViewShieldEngine.setFaceTrackingEnabled(value);
    await AsyncStorage.setItem('viewShield_faceTracking', value ? 'true' : 'false');
  };

  const handleScheduleToggle = async (id: string, value: boolean) => {
    const newSchedules = schedules.map(s => s.id === id ? { ...s, enabled: value } : s);
    setSchedules(newSchedules);
    ViewShieldEngine.setSchedules(newSchedules);
    await AsyncStorage.setItem('viewShield_schedules', JSON.stringify(newSchedules));
  };

  const handleWifiModeToggle = async (value: boolean) => {
    setWifiSafeMode(value);
    ViewShieldEngine.setWifiSafeMode(value);
    await AsyncStorage.setItem('viewShield_wifiSafeMode', value ? 'true' : 'false');
  };

  const handleScreenCaptureToggle = async (value: boolean) => {
    setScreenCaptureProtection(value);
    ViewShieldEngine.setScreenCaptureProtection(value);
    await AsyncStorage.setItem('viewShield_screenCapture', value ? 'true' : 'false');
  };

  const handleDebugToggle = async (value: boolean) => {
    setDebugMode(value);
    ViewShieldEngine.setDebugMode(value);
  };


  const handlePatternChange = async (pattern: PatternType) => {
    setSelectedPattern(pattern);
    ViewShieldEngine.setPattern(pattern);
    await AsyncStorage.setItem('viewShield_pattern', pattern);
  };

  const handleStrategyChange = async (strategy: ProtectionStrategy) => {
    setProtectionStrategy(strategy);
    ViewShieldEngine.setProtectionStrategy(strategy);
    await AsyncStorage.setItem('viewShield_protectionStrategy', strategy);
  };

  const handleProtectionModeChange = async (mode: ProtectionMode) => {
    setProtectionMode(mode);
    ViewShieldEngine.setProtectionMode(mode);
    await AsyncStorage.setItem('viewShield_protectionMode', mode);
  };

  const handlePatternColorChange = async (color: string) => {
    setPatternColor(color);
    ViewShieldEngine.setPatternColor(color);
    await AsyncStorage.setItem('viewShield_patternColor', color);
  };

  const handleShakeActionChange = async (action: ShakeAction) => {
    setShakeAction(action);
    ViewShieldEngine.setShakeAction(action);
    await AsyncStorage.setItem('viewShield_shakeAction', action);
  };

  const handleCamouflageTypeChange = async (type: CamouflageType) => {
    setCamouflageType(type);
    ViewShieldEngine.setCamouflageType(type);
    await AsyncStorage.setItem('viewShield_camouflageType', type);
  };

  // Define PATTERN_COLORS locally with 'code' property
  const PATTERN_COLORS = [
    { name: 'Siyah', code: '#000000' },
    { name: 'Gri', code: '#4b5563' },
    { name: 'Koyu Mavi', code: '#1e3a8a' },
    { name: 'Koyu Yeşil', code: '#064e3b' },
  ];

  // Theme mode options
  const themeModes = [
    { key: 'system' as const, label: '🌓 Sistem', desc: 'Cihaz ayarına göre' },
    { key: 'light' as const, label: '☀️ Açık', desc: 'Her zaman açık tema' },
    { key: 'dark' as const, label: '🌙 Koyu', desc: 'Her zaman koyu tema' },
  ];

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header with Back Button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={[styles.backText, { color: colors.tint }]}>← {t('home')}</Text>
          </TouchableOpacity>
          <ThemedText type="title" style={[styles.title, { color: colors.text }]}>{t('settings')}</ThemedText>
          <View style={{ width: 60 }} />
        </View>

        {/* Sensitivity Setting */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">{t('sensitivity') || 'Hassasiyet'}</ThemedText>
          <ThemedText style={styles.description}>
            {t('sensitivityDescription') || 'Gizlilik filtresinin devreye gireceği açıyı ayarlayın.'}
          </ThemedText>

          {/* Current Value Display */}
          <View style={styles.valueContainer}>
            <Text style={[styles.valueText, { color: colors.text }]}>{Math.round(sensitivity * 100)}%</Text>
          </View>

          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={0.1}
            maximumValue={2.0}
            value={sensitivity}
            onSlidingComplete={handleSensitivityChange}
            minimumTrackTintColor="#007AFF"
            maximumTrackTintColor="#ddd"
            thumbTintColor="#007AFF"
          />
          <View style={styles.sliderLabels}>
            <Text style={[styles.labelText, { color: colors.textSecondary }]}>{t('lessSensitive') || 'Daha Az'}</Text>
            <Text style={[styles.labelText, { color: colors.textSecondary }]}>{t('moreSensitive') || 'Daha Hassas'}</Text>
          </View>
        </View>


        {/* Face Tracking Toggle */}
        <View style={[styles.card, { backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <ThemedText type="subtitle">{t('faceTracking')}</ThemedText>
            <ThemedText style={styles.description}>{t('faceTrackingDescription')}</ThemedText>
            <Text style={{ fontSize: 11, color: '#FF3B30', marginTop: 4 }}>{t('faceTrackingWarning')}</Text>
          </View>
          <Switch
            value={faceTracking}
            onValueChange={handleFaceTrackingToggle}
            trackColor={{ false: "#767577", true: "#4ADE80" }}
            thumbColor={faceTracking ? "#fff" : "#f4f3f4"}
          />
        </View>

        {/* Pattern Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🎨 Filtre Deseni</ThemedText>
          <ThemedText style={styles.description}>
            Gizlilik filtresinin görünümünü seçin.
          </ThemedText>

          <View style={styles.patternRow}>
            {(['lines', 'noise', 'text', 'glitch'] as const).map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.patternBtn,
                  selectedPattern === p && styles.patternBtnActive,
                  {
                    backgroundColor: selectedPattern === p ? (colors.tint + '20') : colors.card,
                    borderColor: selectedPattern === p ? colors.tint : 'transparent'
                  }
                ]}
                onPress={() => handlePatternChange(p as any)}
              >
                <Text style={styles.patternIcon}>
                  {p === 'lines' ? '🔄' : p === 'noise' ? '📺' : p === 'text' ? '📝' : '⚡'}
                </Text>
                <Text style={[
                  styles.patternLabel,
                  selectedPattern === p && styles.patternLabelActive,
                  { color: colors.text }
                ]}>
                  {p === 'lines' ? 'Çizgi' : p === 'noise' ? 'Parazit' : p === 'text' ? 'Metin' : 'Glitch'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Pattern Color Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🎨 Desen Rengi</ThemedText>
          <ThemedText style={styles.description}>
            Gizlilik filtresinin rengini özelleştirin.
          </ThemedText>

          <View style={styles.colorRow}>
            {PATTERN_COLORS.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[
                  styles.colorBtn,
                  patternColor === c.code && styles.colorBtnActive,
                  { backgroundColor: c.code }
                ]}
                onPress={() => handlePatternColorChange(c.code)}
              >
                {patternColor === c.code && (
                  <Text style={styles.colorCheck}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Protection Mode Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🎯 {t('protectionMode')}</ThemedText>
          <ThemedText style={styles.description}>
            {t('protectionModeDesc')}
          </ThemedText>

          <View style={styles.patternRow}>
            <TouchableOpacity
              style={[
                styles.patternBtn,
                protectionMode === 'full' && styles.patternBtnActive,
                {
                  backgroundColor: protectionMode === 'full' ? (colors.tint + '20') : colors.card,
                  borderColor: protectionMode === 'full' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => handleProtectionModeChange('full')}
            >
              <Text style={styles.patternIcon}>🛡️</Text>
              <Text style={[
                styles.patternLabel,
                protectionMode === 'full' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                ⏹️ {t('full' as any) || 'Tam Ekran (Her Yön)'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.patternBtn,
                protectionMode === 'directional' && styles.patternBtnActive,
                {
                  backgroundColor: protectionMode === 'directional' ? (colors.tint + '20') : colors.card,
                  borderColor: protectionMode === 'directional' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => handleProtectionModeChange('directional')}
            >
              <Text style={styles.patternIcon}>↔️</Text>
              <Text style={[
                styles.patternLabel,
                protectionMode === 'directional' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                ↔️ {t('directional' as any) || 'Yönsel (Sadece Yanlar)'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Protection Strategy Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">⚙️ Koruma Modu</ThemedText>
          <ThemedText style={styles.description}>
            Hangi sensörlerin kullanılacağını seçin.
          </ThemedText>

          {/* Hybrid Mode (Recommended) */}
          <TouchableOpacity
            style={[
              styles.strategyBtn,
              protectionStrategy === 'hybrid' && styles.strategyBtnActive,
              { borderColor: protectionStrategy === 'hybrid' ? colors.tint : 'transparent', backgroundColor: protectionStrategy === 'hybrid' ? (colors.tint + '10') : 'transparent' }
            ]}
            onPress={() => handleStrategyChange('hybrid')}
          >
            <View style={styles.strategyHeader}>
              <Text style={styles.strategyTitle}>🚀 Akıllı Koruma (Önerilen)</Text>
              {protectionStrategy === 'hybrid' && <Text style={{ color: colors.tint }}>✓</Text>}
            </View>
            <Text style={[styles.strategyDesc, { color: colors.textSecondary }]}>Eğim sensörü + Yüz tanıma birlikte çalışır. Omuz üstü koruması aktif.</Text>
          </TouchableOpacity>

          {/* Gyro Only */}
          <TouchableOpacity
            style={[
              styles.strategyBtn,
              protectionStrategy === 'gyro_only' && styles.strategyBtnActive,
              { borderColor: protectionStrategy === 'gyro_only' ? colors.tint : 'transparent', backgroundColor: protectionStrategy === 'gyro_only' ? (colors.tint + '10') : 'transparent' }
            ]}
            onPress={() => handleStrategyChange('gyro_only')}
          >
            <View style={styles.strategyHeader}>
              <Text style={styles.strategyTitle}>📐 Sadece Eğim (Pil Dostu)</Text>
              {protectionStrategy === 'gyro_only' && <Text style={{ color: colors.tint }}>✓</Text>}
            </View>
            <Text style={[styles.strategyDesc, { color: colors.textSecondary }]}>Kamera açılmaz. Sadece telefonu yana çevirdiğinizde koruma devreye girer.</Text>
          </TouchableOpacity>

          {/* Face Only */}
          <TouchableOpacity
            style={[
              styles.strategyBtn,
              protectionStrategy === 'face_only' && styles.strategyBtnActive,
              { borderColor: protectionStrategy === 'face_only' ? colors.tint : 'transparent', backgroundColor: protectionStrategy === 'face_only' ? (colors.tint + '10') : 'transparent' }
            ]}
            onPress={() => handleStrategyChange('face_only')}
          >
            <View style={styles.strategyHeader}>
              <Text style={styles.strategyTitle}>👁️ Sadece Yüz Tanıma</Text>
              {protectionStrategy === 'face_only' && <Text style={{ color: colors.tint }}>✓</Text>}
            </View>
            <Text style={[styles.strategyDesc, { color: colors.textSecondary }]}>Telefonu nasıl tuttuğunuz fark etmez, sadece yüzünüz ekrandan gidince koruma açılır.</Text>
          </TouchableOpacity>

        </View>

        {/* Scheduled Protection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">⏰ Zamanlanmış Koruma</ThemedText>
          <ThemedText style={styles.description}>
            Belirli saatlerde otomatik koruma aktif olur.
          </ThemedText>

          {schedules.map((schedule) => (
            <View key={schedule.id} style={[styles.settingRow, { marginTop: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.scheduleTitle, { color: colors.text }]}>
                  {schedule.id === 'morning-commute' ? 'Sabah Metrosu' :
                    schedule.id === 'evening-commute' ? 'Akşam Metrosu' : schedule.id}
                </Text>
                <Text style={[styles.scheduleTime, { color: colors.textSecondary }]}>
                  {schedule.startTime} - {schedule.endTime} • {schedule.days.includes(1) ? 'Hafta İçi' : 'Hafta Sonu'}
                </Text>
              </View>
              <Switch
                value={schedule.enabled}
                onValueChange={(val) => handleScheduleToggle(schedule.id, val)}
                trackColor={{ false: "#767577", true: "#4ADE80" }}
                thumbColor={"#f4f3f4"}
              />
            </View>
          ))}

          <View style={[styles.settingRow, { marginTop: 20, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 15 }]}>
            <View style={{ flex: 1 }}>
              <ThemedText style={{ fontSize: 16, fontWeight: '600' }}>📡 WiFi Güvenli Bölge</ThemedText>
              <ThemedText style={styles.description}>
                WiFi'ye bağlıyken korumayı otomatik kapat.
              </ThemedText>
            </View>
            <Switch
              value={wifiSafeMode}
              onValueChange={handleWifiModeToggle}
              trackColor={{ false: "#767577", true: "#4ADE80" }}
              thumbColor={"#f4f3f4"}
            />
          </View>

          <View style={[styles.settingRow, { marginTop: 10 }]}>
            <View style={{ flex: 1 }}>
              <ThemedText style={{ fontSize: 16, fontWeight: '600' }}>📸 Ekran Görüntüsü Engelle</ThemedText>
              <ThemedText style={styles.description}>
                Ekran görüntüsü ve kaydını engelle (Android).
              </ThemedText>
            </View>
            <Switch
              value={screenCaptureProtection}
              onValueChange={handleScreenCaptureToggle}
              trackColor={{ false: "#767577", true: "#4ADE80" }}
              thumbColor={"#f4f3f4"}
            />
          </View>
        </View>

        {/* Permissions Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🔑 Sistem İzinleri</ThemedText>
          <ThemedText style={styles.description}>
            Otomatik koruma için gerekli izinler.
          </ThemedText>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>Uygulama Algılama</Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>Diğer uygulamaların kullanımını algıla</Text>
            </View>
            <Switch
              value={usagePermission}
              onValueChange={handlePermissionRequest}
              trackColor={{ false: "#767577", true: "#4ADE80" }}
              thumbColor={"#f4f3f4"}
            />
          </View>
        </View>

        {/* Developer Options */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: '#FF9500', borderWidth: 1 }]}>
          <ThemedText type="subtitle">👨‍💻 Geliştirici Modu</ThemedText>
          <ThemedText style={styles.description}>
            Uygulama durumunu ve sensör verilerini ekranda görün.
          </ThemedText>

          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>Debug Overlay</Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>Hata ayıklama penceresini göster</Text>
            </View>
            <Switch
              value={debugMode}
              onValueChange={handleDebugToggle}
              trackColor={{ false: "#767577", true: "#FF9500" }}
              thumbColor={"#f4f3f4"}
            />
          </View>

          <View style={{ marginTop: 15, gap: 10 }}>
            <TouchableOpacity
              style={{ backgroundColor: '#007AFF', padding: 12, borderRadius: 8, alignItems: 'center' }}
              onPress={() => AppDetection.requestPermission()}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Kullanım İznini Düzelt</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ backgroundColor: '#34C759', padding: 12, borderRadius: 8, alignItems: 'center' }}
              onPress={() => {
                import('../../modules/overlay').then(m => m.default.requestPermission());
              }}
            >
              <Text style={{ color: 'white', fontWeight: 'bold' }}>Overlay İznini Düzelt</Text>
            </TouchableOpacity>
          </View>
        </View>


        {/* Shake Action Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">👋 Sallama Aksiyonu</ThemedText>
          <ThemedText style={styles.description}>
            Telefon hızla sallandığında ne olsun?
          </ThemedText>

          <View style={styles.patternRow}>
            <TouchableOpacity
              style={[
                styles.patternBtn,
                shakeAction === 'max_privacy' && styles.patternBtnActive,
                {
                  backgroundColor: shakeAction === 'max_privacy' ? (colors.tint + '20') : colors.card,
                  borderColor: shakeAction === 'max_privacy' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => handleShakeActionChange('max_privacy')}
            >
              <Text style={styles.patternIcon}>🔒</Text>
              <Text style={[
                styles.patternLabel,
                shakeAction === 'max_privacy' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                Maksimum Gizlilik
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.patternBtn,
                shakeAction === 'camouflage' && styles.patternBtnActive,
                {
                  backgroundColor: shakeAction === 'camouflage' ? (colors.tint + '20') : colors.card,
                  borderColor: shakeAction === 'camouflage' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => handleShakeActionChange('camouflage')}
            >
              <Text style={styles.patternIcon}>🕵️‍♂️</Text>
              <Text style={[
                styles.patternLabel,
                shakeAction === 'camouflage' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                Kamuflaj Modu
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Camouflage Type Selection */}
        {shakeAction === 'camouflage' && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <ThemedText type="subtitle">🎭 Kamuflaj Ekranı</ThemedText>
            <ThemedText style={styles.description}>
              Kamuflaj aktif olduğunda görünecek sahte ekran.
            </ThemedText>

            <View style={styles.patternRow}>
              {CAMOUFLAGE_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.patternBtn,
                    camouflageType === option.id && styles.patternBtnActive,
                    {
                      backgroundColor: camouflageType === option.id ? (colors.tint + '20') : colors.card,
                      borderColor: camouflageType === option.id ? colors.tint : 'transparent'
                    }
                  ]}
                  onPress={() => handleCamouflageTypeChange(option.id as any)}
                >
                  <Text style={styles.patternIcon}>{option.icon}</Text>
                  <Text style={[
                    styles.patternLabel,
                    camouflageType === option.id && styles.patternLabelActive,
                    { color: colors.text }
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Theme Mode Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🎨 Tema Modu</ThemedText>
          <ThemedText style={styles.description}>
            Uygulama görünümünü özelleştirin.
          </ThemedText>

          <View style={styles.patternRow}>
            {themeModes.map((mode) => (
              <TouchableOpacity
                key={mode.key}
                style={[
                  styles.patternBtn,
                  themeMode === mode.key && styles.patternBtnActive,
                  {
                    backgroundColor: themeMode === mode.key ? (colors.tint + '20') : colors.card,
                    borderColor: themeMode === mode.key ? colors.tint : 'transparent'
                  }
                ]}
                onPress={() => setThemeMode(mode.key)}
              >
                <Text style={styles.patternIcon}>{mode.label.split(' ')[0]}</Text>
                <Text style={[
                  styles.patternLabel,
                  themeMode === mode.key && styles.patternLabelActive,
                  { color: colors.text }
                ]}>
                  {mode.label.split(' ').slice(1).join(' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Language Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ThemedText type="subtitle">🌍 {t('language') || 'Dil'}</ThemedText>
          <ThemedText style={styles.description}>
            {t('languageDesc' as any) || 'Uygulama dilini değiştirin.'}
          </ThemedText>

          <View style={styles.patternRow}>
            <TouchableOpacity
              style={[
                styles.patternBtn,
                language === 'tr' && styles.patternBtnActive,
                {
                  backgroundColor: language === 'tr' ? (colors.tint + '20') : colors.card,
                  borderColor: language === 'tr' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => setLanguage('tr')}
            >
              <Text style={styles.patternIcon}>🇹🇷</Text>
              <Text style={[
                styles.patternLabel,
                language === 'tr' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                Türkçe
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.patternBtn,
                language === 'en' && styles.patternBtnActive,
                {
                  backgroundColor: language === 'en' ? (colors.tint + '20') : colors.card,
                  borderColor: language === 'en' ? colors.tint : 'transparent'
                }
              ]}
              onPress={() => setLanguage('en')}
            >
              <Text style={styles.patternIcon}>🇬🇧</Text>
              <Text style={[
                styles.patternLabel,
                language === 'en' && styles.patternLabelActive,
                { color: colors.text }
              ]}>
                English
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: themeMode === 'dark' ? '#1E293B' : '#E8F4FD' }]}>
          <ThemedText type="defaultSemiBold">💡 {t('tip') || 'İpucu'}</ThemedText>
          <ThemedText style={[styles.infoText, { color: themeMode === 'dark' ? '#94A3B8' : '#555' }]}>
            {t('sensitivityTip') || 'Daha yüksek hassasiyet = Daha küçük açılarda koruma aktif olur.'}
          </ThemedText>
        </View>
      </ScrollView>
    </ThemedView >
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
  },
  title: {
    textAlign: 'center',
  },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  description: {
    color: '#999',
    marginTop: 5,
    marginBottom: 15,
  },
  valueContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  valueText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#007AFF', // Keep blue
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  labelText: {
    color: '#999',
    fontSize: 12,
  },
  infoCard: {
    borderRadius: 12,
    padding: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  infoText: {
    marginTop: 5,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  warningBox: {
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  warningText: {
    fontSize: 12,
  },
  patternRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  patternBtn: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    marginHorizontal: 4,
    borderWidth: 2,
  },
  patternBtnActive: {
    // Background dynamic
    borderColor: '#007AFF',
  },
  patternIcon: {
    fontSize: 24,
    marginBottom: 5,
  },
  patternLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  patternLabelActive: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 15,
  },
  colorBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorBtnActive: {
    borderColor: '#4ADE80',
    borderWidth: 3,
  },
  colorCheck: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scheduleTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  scheduleTime: {
    fontSize: 13,
    color: '#888',
  },
  strategyBtn: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 10,
  },
  strategyBtnActive: {
    // styles handled inline
  },
  strategyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  strategyTitle: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  strategyDesc: {
    fontSize: 12,
  },
});
