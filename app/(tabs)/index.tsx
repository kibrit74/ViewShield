import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalization } from '../../hooks/use-localization';
import OverlayModule from '../../modules/overlay';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

// Mock data for apps. In a real app, you'd use a native module to get installed apps.
import AILearningCard from '../../components/AILearningCard';
import Dashboard from '../../components/Dashboard';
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
            t('overlayPermissionTitle'),
            t('overlayPermissionMessage'),
            [
              { text: t('grantPermission'), onPress: () => OverlayModule.openOverlaySettings() },
              { text: t('cancel'), style: "cancel" }
            ]
          );
        }
      };

      checkPerms();
    }

    // Check initial engine state
    const running = ViewShieldEngine.getIsRunning();
    setIsEnabled(running);
    setFaceTrackingEnabled(ViewShieldEngine.isFaceTrackingEnabled());

    // Listen for state changes from engine (if engine emits events)
    // ViewShieldEngine.addListener('onStateChange', (state) => setIsEnabled(state.running));

  }, []);

  const toggleSwitch = async () => {
    if (isEnabled) {
      ViewShieldEngine.stop();
      setIsEnabled(false);
    } else {
      ViewShieldEngine.start();
      setIsEnabled(true);
    }
  };

  const toggleFaceTracking = async () => {
    const newState = !faceTrackingEnabled;
    setFaceTrackingEnabled(newState);
    await ViewShieldEngine.setFaceTrackingEnabled(newState);
  };

  const toggleDndMode = async () => {
    if (dndActive) {
      ViewShieldEngine.disableDND();
      setDndActive(false);
      setDndRemaining(null);
    } else {
      // Enable for 1 hour by default
      ViewShieldEngine.enableDND(60);
      setDndActive(true);
      setDndRemaining("60m");
    }
  };


  return (
    <ThemedView style={styles.container}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* DASHBOARD COMPONENT INTEGRATION */}
        <View style={{ marginTop: 50 }}>
          <Dashboard />
        </View>

        {/* AI LEARNING STATUS CARD */}
        <AILearningCard />

        <ThemedView style={styles.titleContainer}>
          <ThemedText type="title">{t('welcome')}</ThemedText>
          <ThemedText type="subtitle" style={{ color: colors.tint }}>{t('secureTitle')}</ThemedText>
        </ThemedView>

        {/* MAIN TOGGLE */}
        <View style={styles.mainToggleContainer}>
          <TouchableOpacity
            style={[styles.powerBtn, { backgroundColor: isEnabled ? '#34C759' : '#FF3B30', shadowColor: isEnabled ? '#34C759' : '#FF3B30' }]}
            onPress={toggleSwitch}
          >
            <IconSymbol size={48} name="power" color="white" />
          </TouchableOpacity>
          <ThemedText type="defaultSemiBold" style={{ marginTop: 10 }}>
            {isEnabled ? t('protectionActive') : t('protectionInactive')}
          </ThemedText>
        </View>

        {/* STATUS CARDS */}
        <View style={styles.grid}>
          {/* Face Tracking - Updated Logic: Checkbox style toggle */}
          <TouchableOpacity
            style={[styles.card, { backgroundColor: colors.card, borderColor: faceTrackingEnabled ? colors.tint : colors.border }]}
            onPress={toggleFaceTracking}
          >
            <IconSymbol size={32} name="faceid" color={faceTrackingEnabled ? colors.tint : colors.textSecondary} />
            <ThemedText style={styles.cardTitle}>{t('faceTracking')}</ThemedText>
            <ThemedText style={styles.cardStatus}>{faceTrackingEnabled ? t('on') : t('off')}</ThemedText>
          </TouchableOpacity>

          {/* DND Mode */}
          <TouchableOpacity
            style={[styles.card, { backgroundColor: colors.card, borderColor: dndActive ? '#5856D6' : colors.border }]}
            onPress={toggleDndMode}
          >
            <IconSymbol size={32} name="moon.fill" color={dndActive ? '#5856D6' : colors.textSecondary} />
            <ThemedText style={styles.cardTitle}>{t('dndMode')}</ThemedText>
            <ThemedText style={styles.cardStatus}>{dndActive ? dndRemaining : t('off')}</ThemedText>
          </TouchableOpacity>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.actionContainer}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.card }]} onPress={() => router.push('/protection-list' as any)}>
            <IconSymbol size={24} name="shield.checkerboard" color={colors.text} />
            <ThemedText>{t('manageApps')}</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.card }]} onPress={() => router.push('/settings')}>
            <IconSymbol size={24} name="gear" color={colors.text} />
            <ThemedText>{t('settings')}</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Security Notification Banner (Fake) */}
        {isEnabled && (
          <SecureNotification visible={true} title={t('protectionActive')} message={t('monitoringMessage')} onClose={() => { }} />
        )}

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  titleContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
    marginBottom: 20
  },
  mainToggleContainer: {
    alignItems: 'center',
    marginBottom: 30
  },
  powerBtn: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10
  },
  grid: {
    flexDirection: 'row',
    gap: 15,
    paddingHorizontal: 20,
    marginBottom: 20
  },
  card: {
    flex: 1,
    padding: 15,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 5
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '600'
  },
  cardStatus: {
    fontSize: 10,
    opacity: 0.7
  },
  actionContainer: {
    paddingHorizontal: 20,
    gap: 10
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    gap: 15
  }
});
