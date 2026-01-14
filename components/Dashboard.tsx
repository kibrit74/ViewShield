import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalization } from '../hooks/use-localization';
import { useTheme } from '../hooks/use-theme';
import { useViewShieldStore } from '../src/store/viewShieldStore';
import PermissionExplanationModal from './modals/PermissionExplanationModal';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function Dashboard() {
    const { colors } = useTheme();
    const { t } = useLocalization();
    // Selector for protected apps count
    const protectedAppsCount = useViewShieldStore(state => state.protectedApps.length);
    const [stats, setStats] = useState({
        privacyScore: 85, // Placeholder for now
        lastScan: new Date().toLocaleTimeString()
    });

    const [showPermissionModal, setShowPermissionModal] = useState(false);

    useEffect(() => {
        checkPermissions();
        // Update timestamp on mount
        setStats(prev => ({ ...prev, lastScan: new Date().toLocaleTimeString() }));
    }, []);

    const checkPermissions = async () => {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'undetermined') {
            setShowPermissionModal(true);
        }
    };

    const handlePermissionContinue = async () => {
        setShowPermissionModal(false);
        await Location.requestForegroundPermissionsAsync();
        // Permission result handled by Engine or next check
    };

    return (
        <View style={styles.container}>
            <PermissionExplanationModal
                visible={showPermissionModal}
                onContinue={handlePermissionContinue}
                onCancel={() => setShowPermissionModal(false)}
            />
            <ThemedView style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ThemedText type="defaultSemiBold">{t('protectedAppsCount')}</ThemedText>
                <ThemedText type="title" style={{ color: colors.tint, fontSize: 32 }}>{protectedAppsCount}</ThemedText>
            </ThemedView>

            <ThemedView style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ThemedText type="defaultSemiBold">{t('privacyScore')}</ThemedText>
                <ThemedText type="title" style={{ color: '#4CAF50', fontSize: 32 }}>{stats.privacyScore}</ThemedText>
            </ThemedView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
        gap: 15
    },
    card: {
        flex: 1,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    }
});
