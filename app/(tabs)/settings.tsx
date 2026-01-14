import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { IconSymbol } from '../../components/ui/icon-symbol';
import { useLocalization } from '../../hooks/use-localization';
import { useTheme } from '../../hooks/use-theme';
import { CAMOUFLAGE_OPTIONS, ScheduleItem } from '../../src/config';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';
import type { CamouflageType, ProtectionMode, ProtectionStrategy, ShakeAction } from '../../src/types';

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
  const { setLanguage, t, language } = useLocalization();
  const { theme, colors, setThemeMode } = useTheme();

  // Load settings on mount
  useEffect(() => {
    loadSettings();
    const interval = setInterval(loadSettings, 2000); // Polling for updates (e.g. schedules changed elsewhere)
    return () => clearInterval(interval);
  }, []);

  const loadSettings = async () => {
    // Sensitivity is stored but getter may not exist, use state default
    // setSensitivity(ViewShieldEngine.getSensitivity()); // Not available
    setProtectionStrategy(ViewShieldEngine.getProtectionStrategy());
    setSelectedPattern(ViewShieldEngine.getPattern());
    setProtectionMode(ViewShieldEngine.getProtectionMode());
    setPatternColor(ViewShieldEngine.getPatternColor());
    setSchedules(ViewShieldEngine.getSchedules());
    setShakeAction(ViewShieldEngine.getShakeAction());
    setCamouflageType(ViewShieldEngine.getCamouflageType());
    setWifiSafeMode(ViewShieldEngine.getWifiSafeMode());
    // setDebugMode(ViewShieldEngine.isDebugMode()); // isDebugMode is private
    // Usage Permission Check
    const hasUsage = ViewShieldEngine.hasUsagePermission();
    setUsagePermission(hasUsage);

    try {
      const screenCapture = await AsyncStorage.getItem('viewShield_screenCaptureProtection');
      setScreenCaptureProtection(screenCapture === 'true');
    } catch (e) { console.warn("Failed to load screen capture setting", e); }
  };

  const handleSave = async () => {
    await ViewShieldEngine.setSensitivity(sensitivity);
    // await ViewShieldEngine.setFaceTrackingEnabled(faceTracking);
    await ViewShieldEngine.setProtectionStrategy(protectionStrategy);
    ViewShieldEngine.setPattern(selectedPattern);
    await ViewShieldEngine.setProtectionMode(protectionMode);
    await ViewShieldEngine.setPatternColor(patternColor);
    await ViewShieldEngine.setSchedules(schedules);
    await ViewShieldEngine.setShakeAction(shakeAction);
    await ViewShieldEngine.setCamouflageType(camouflageType);
    await ViewShieldEngine.setWifiSafeMode(wifiSafeMode);
    await ViewShieldEngine.setDebugMode(debugMode); // Save debug mode
    try {
      await AsyncStorage.setItem('viewShield_screenCaptureProtection', String(screenCaptureProtection));
      await ViewShieldEngine.setScreenCaptureProtection(screenCaptureProtection);
    } catch (e) { console.error("Failed to save screen capture", e) }

    // Force engine update
    // ViewShieldEngine.updateConfig(); // Method doesn't exist
  };

  // Auto-save on changes
  useEffect(() => {
    handleSave();
  }, [sensitivity, faceTracking, protectionStrategy, selectedPattern, protectionMode, patternColor, schedules, shakeAction, camouflageType, wifiSafeMode, screenCaptureProtection, debugMode]);

  const toggleSchedule = (id: string) => {
    const updated = schedules.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s);
    setSchedules(updated);
  };

  const removeSchedule = (id: string) => {
    const updated = schedules.filter(s => s.id !== id);
    setSchedules(updated);
  };

  const requestUsagePermission = () => {
    ViewShieldEngine.requestUsagePermission();
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <IconSymbol name="arrow.backward" size={24} color={colors.text} />
          </TouchableOpacity>
          <ThemedText type="title">{t('settings')}</ThemedText>
        </View>

        {/* Permission Warning */}
        {!usagePermission && (
          <View style={[styles.section, { borderColor: '#FFA500', borderWidth: 1 }]}>
            <ThemedText type="defaultSemiBold" style={{ color: '#FFA500' }}>⚠️ {t('missingPermission')}</ThemedText>
            <ThemedText style={{ marginBottom: 10 }}>{t('usagePermissionRequired')}</ThemedText>
            <TouchableOpacity style={[styles.button, { backgroundColor: '#FFA500' }]} onPress={requestUsagePermission}>
              <Text style={styles.buttonText}>{t('grantPermission')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* General */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="subtitle">{t('general')}</ThemedText>

          <View style={styles.row}>
            <ThemedText>{t('language')}</ThemedText>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setLanguage('en')}><ThemedText type={language === 'en' ? 'defaultSemiBold' : 'default'}>EN</ThemedText></TouchableOpacity>
              <TouchableOpacity onPress={() => setLanguage('tr')}><ThemedText type={language === 'tr' ? 'defaultSemiBold' : 'default'}>TR</ThemedText></TouchableOpacity>
            </View>
          </View>

          <View style={styles.row}>
            <ThemedText>{t('theme')}</ThemedText>
            <TouchableOpacity onPress={() => setThemeMode(theme === 'dark' ? 'light' : 'dark')}>
              <ThemedText>{theme === 'dark' ? `🌙 ${t('darkTheme')}` : `☀️ ${t('lightTheme')}`}</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sensitivity */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="subtitle">{t('sensitivity')} ({sensitivity.toFixed(2)})</ThemedText>
          <Slider
            style={{ width: '100%', height: 40 }}
            minimumValue={0}
            maximumValue={1}
            value={sensitivity}
            onValueChange={setSensitivity}
            minimumTrackTintColor={colors.tint}
            maximumTrackTintColor="#000000"
          />
        </View>

        {/* Protection Mode */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="subtitle">{t('protectionMode')}</ThemedText>
          <View style={styles.optionRow}>
            <TouchableOpacity onPress={() => setProtectionMode('full')} style={[styles.optionBtn, protectionMode === 'full' && { backgroundColor: colors.tint }]}>
              <Text style={[styles.optionText, protectionMode === 'full' && { color: 'white' }]}>{t('protectionModeFull')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setProtectionMode('directional')} style={[styles.optionBtn, protectionMode === 'directional' && { backgroundColor: colors.tint }]}>
              <Text style={[styles.optionText, protectionMode === 'directional' && { color: 'white' }]}>{t('protectionModeDirectional')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pattern Config - Show when protection mode is full or directional */}
        {(protectionMode === 'full' || protectionMode === 'directional') && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ThemedText type="subtitle">{t('patternStyle')}</ThemedText>
            <View style={styles.optionRow}>
              {(['lines', 'noise', 'text', 'glitch'] as const).map(p => (
                <TouchableOpacity key={p} onPress={() => setSelectedPattern(p)} style={[styles.optionBtn, selectedPattern === p && { backgroundColor: colors.tint }]}>
                  <Text style={[styles.optionText, selectedPattern === p && { color: 'white' }]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <ThemedText type="subtitle" style={{ marginTop: 10 }}>{t('patternColor')}</ThemedText>
            <View style={styles.optionRow}>
              {(['#000000', '#FFFFFF', '#FF0000', '#00FF00', '#0000FF'] as const).map(c => (
                <TouchableOpacity key={c} onPress={() => setPatternColor(c)} style={[styles.colorBtn, { backgroundColor: c }, patternColor === c && { borderWidth: 2, borderColor: colors.tint }]} />
              ))}
            </View>
          </View>
        )}

        {/* Camouflage */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="subtitle">{t('camouflage')}</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 10 }}>
            {CAMOUFLAGE_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.id}
                style={[styles.camoCard, camouflageType === opt.id && { borderColor: colors.tint, borderWidth: 2 }]}
                onPress={() => setCamouflageType(opt.id as CamouflageType)}
              >
                <Text style={{ fontSize: 20 }}>{opt.icon}</Text>
                <ThemedText style={{ fontSize: 12 }}>{opt.label}</ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Advanced Logic */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="subtitle">{t('advancedLogic')}</ThemedText>

          <View style={styles.row}>
            <ThemedText>{t('shakeAction')}</ThemedText>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              <TouchableOpacity onPress={() => setShakeAction('none')}><ThemedText style={shakeAction === 'none' && { color: colors.tint, fontWeight: 'bold' }}>None</ThemedText></TouchableOpacity>
              <TouchableOpacity onPress={() => setShakeAction('toggle')}><ThemedText style={shakeAction === 'toggle' && { color: colors.tint, fontWeight: 'bold' }}>Toggle</ThemedText></TouchableOpacity>
              <TouchableOpacity onPress={() => setShakeAction('panic')}><ThemedText style={shakeAction === 'panic' && { color: colors.tint, fontWeight: 'bold' }}>Panic</ThemedText></TouchableOpacity>
            </View>
          </View>

          <View style={styles.row}>
            <ThemedText>{t('wifiSafeMode')}</ThemedText>
            <Switch value={wifiSafeMode} onValueChange={setWifiSafeMode} />
          </View>

          <View style={styles.row}>
            <ThemedText>{t('screenCaptureProtection')}</ThemedText>
            <Switch value={screenCaptureProtection} onValueChange={setScreenCaptureProtection} />
          </View>

          <View style={styles.row}>
            <ThemedText>{t('debugMode')}</ThemedText>
            <Switch value={debugMode} onValueChange={setDebugMode} trackColor={{ false: '#767577', true: '#81b0ff' }} thumbColor={debugMode ? '#f5dd4b' : '#f4f3f4'} />
          </View>
        </View>

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
    gap: 20
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 10
  },
  backBtn: {
    padding: 5
  },
  section: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 5
  },
  optionBtn: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ddd',
  },
  optionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333'
  },
  colorBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#ccc'
  },
  camoCard: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5
  },
  button: {
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold'
  }
});
