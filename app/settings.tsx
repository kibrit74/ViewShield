import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { useLocalization } from '../hooks/use-localization';
import ViewShieldEngine from '../src/services/ViewShieldEngine';

export default function SettingsScreen() {
  const [sensitivity, setSensitivity] = useState(0.5);
  const [faceTracking, setFaceTracking] = useState(false);
  const [selectedPattern, setSelectedPattern] = useState<'lines' | 'dots' | 'grid' | 'solid'>('lines');
  const router = useRouter();
  const { t } = useLocalization();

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
      } catch (e) {
        console.error('Failed to load settings', e);
      }
    };
    loadSettings();
  }, []);

  const handleSensitivityChange = async (value: number) => {
    setSensitivity(value);
    ViewShieldEngine.setSensitivity(value);
    await AsyncStorage.setItem('viewShield_sensitivity', value.toString());
  };

  const handleFaceTrackingToggle = async (value: boolean) => {
    setFaceTracking(value);
    await AsyncStorage.setItem('viewShield_faceTracking', value ? 'true' : 'false');
    // Note: App needs to reload for change to take effect in _layout.tsx
  };

  const handlePatternChange = async (pattern: 'lines' | 'dots' | 'grid' | 'solid') => {
    setSelectedPattern(pattern);
    ViewShieldEngine.setPattern(pattern);
    await AsyncStorage.setItem('viewShield_pattern', pattern);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header with Back Button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← {t('home')}</Text>
          </TouchableOpacity>
          <ThemedText type="title" style={styles.title}>{t('settings')}</ThemedText>
          <View style={{ width: 60 }} />
        </View>

        {/* Sensitivity Setting */}
        <View style={styles.card}>
          <ThemedText type="subtitle">{t('sensitivity') || 'Hassasiyet'}</ThemedText>
          <ThemedText style={styles.description}>
            {t('sensitivityDescription') || 'Gizlilik filtresinin devreye gireceği açıyı ayarlayın.'}
          </ThemedText>

          {/* Current Value Display */}
          <View style={styles.valueContainer}>
            <Text style={styles.valueText}>{Math.round(sensitivity * 100)}%</Text>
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
            <Text style={styles.labelText}>{t('lessSensitive') || 'Daha Az'}</Text>
            <Text style={styles.labelText}>{t('moreSensitive') || 'Daha Hassas'}</Text>
          </View>
        </View>

        {/* Pattern Selection */}
        <View style={styles.card}>
          <ThemedText type="subtitle">🎨 Filtre Deseni</ThemedText>
          <ThemedText style={styles.description}>
            Gizlilik filtresinin görünümünü seçin.
          </ThemedText>

          <View style={styles.patternRow}>
            {(['lines', 'dots', 'grid', 'solid'] as const).map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.patternBtn,
                  selectedPattern === p && styles.patternBtnActive,
                ]}
                onPress={() => handlePatternChange(p)}
              >
                <Text style={styles.patternIcon}>
                  {p === 'lines' ? '🔄' : p === 'dots' ? '⚫' : p === 'grid' ? '⬛' : '🕶️'}
                </Text>
                <Text style={[
                  styles.patternLabel,
                  selectedPattern === p && styles.patternLabelActive
                ]}>
                  {p === 'lines' ? 'Çizgi' : p === 'dots' ? 'Nokta' : p === 'grid' ? 'Kare' : 'Düz'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Face Tracking Setting */}
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle">👁️ Yüz Takibi</ThemedText>
              <ThemedText style={styles.description}>
                Ekrana bakan yüz yoksa korumayı otomatik aktif et.
              </ThemedText>
            </View>
            <Switch
              value={faceTracking}
              onValueChange={handleFaceTrackingToggle}
              trackColor={{ false: "#767577", true: "#4ADE80" }}
              thumbColor={"#f4f3f4"}
            />
          </View>
          {faceTracking && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                ⚠️ Bu özellik ön kamerayı kullanır ve pil tüketimini artırabilir.
              </Text>
            </View>
          )}
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <ThemedText type="defaultSemiBold">💡 {t('tip') || 'İpucu'}</ThemedText>
          <ThemedText style={styles.infoText}>
            {t('sensitivityTip') || 'Daha yüksek hassasiyet = Daha küçük açılarda koruma aktif olur.'}
          </ThemedText>
        </View>
      </ScrollView>
    </ThemedView>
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
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  description: {
    color: '#666',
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
    color: '#007AFF',
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  labelText: {
    color: '#888',
    fontSize: 12,
  },
  infoCard: {
    backgroundColor: '#E8F4FD',
    borderRadius: 12,
    padding: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  infoText: {
    color: '#555',
    marginTop: 5,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  warningBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  warningText: {
    color: '#92400E',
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
    backgroundColor: '#fff',
    marginHorizontal: 4,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  patternBtnActive: {
    borderColor: '#007AFF',
    backgroundColor: '#E8F4FD',
  },
  patternIcon: {
    fontSize: 24,
    marginBottom: 5,
  },
  patternLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  patternLabelActive: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
});
