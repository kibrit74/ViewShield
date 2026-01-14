import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { useLocalization } from '../../hooks/use-localization';
import { useTheme } from '../../hooks/use-theme';
import AppMonitor from '../../modules/app-monitor';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

interface InstalledApp {
    name: string;
    package: string;
    isProtected: boolean;
}

export default function ProtectionListScreen() {
    const [apps, setApps] = useState<InstalledApp[]>([]);
    const [protectedApps, setProtectedApps] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const router = useRouter();
    const { t } = useLocalization();
    const { colors } = useTheme();

    // Load protected apps and installed apps
    const loadData = useCallback(async () => {
        try {
            // Load protected apps from storage
            const storedApps = await AsyncStorage.getItem('viewShield_protectedApps');
            const protectedList = storedApps ? JSON.parse(storedApps) : [];
            setProtectedApps(protectedList);

            // Get installed apps from native module
            const installedApps = AppMonitor.getInstalledApps();

            if (installedApps && installedApps.length > 0) {
                const appsWithProtection: InstalledApp[] = installedApps.map(app => ({
                    name: app.name,
                    package: app.package,
                    isProtected: protectedList.includes(app.package)
                }));
                setApps(appsWithProtection);
            } else {
                // Fallback for when native module returns null
                setApps([]);
            }
        } catch (e) {
            console.warn('Failed to load apps', e);
            console.warn('Failed to load apps', e);
            Alert.alert(t('error'), t('appListLoadError'));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadData();
    }, [loadData]);

    const toggleProtection = async (packageName: string) => {
        let newProtectedList: string[];

        if (protectedApps.includes(packageName)) {
            newProtectedList = protectedApps.filter(p => p !== packageName);
        } else {
            newProtectedList = [...protectedApps, packageName];
        }

        setProtectedApps(newProtectedList);

        // Update apps state
        setApps(prev => prev.map(app => ({
            ...app,
            isProtected: newProtectedList.includes(app.package)
        })));

        // Save to storage and engine
        await AsyncStorage.setItem('viewShield_protectedApps', JSON.stringify(newProtectedList));
        ViewShieldEngine.setProtectedApps(newProtectedList);
    };

    // Filter apps based on search
    const filteredApps = apps.filter(app =>
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.package.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Separate protected and unprotected apps
    const protectedAppsList = filteredApps.filter(app => app.isProtected);
    const unprotectedAppsList = filteredApps.filter(app => !app.isProtected);

    const renderAppItem = ({ item }: { item: InstalledApp }) => (
        <View style={[styles.appItem, { backgroundColor: colors.card, borderColor: item.isProtected ? colors.tint : colors.border }]}>
            <View style={styles.appInfo}>
                <View style={[styles.appIcon, { backgroundColor: item.isProtected ? colors.tint : '#ddd' }]}>
                    <Ionicons
                        name={item.isProtected ? "shield-checkmark" : "apps"}
                        size={20}
                        color={item.isProtected ? "white" : "#666"}
                    />
                </View>
                <View style={styles.appTexts}>
                    <Text style={[styles.appName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[styles.packageName, { color: colors.textSecondary }]} numberOfLines={1}>{item.package}</Text>
                </View>
            </View>
            <Switch
                value={item.isProtected}
                onValueChange={() => toggleProtection(item.package)}
                trackColor={{ false: '#767577', true: colors.tint }}
                thumbColor={item.isProtected ? '#fff' : '#f4f3f4'}
            />
        </View>
    );

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color={colors.tint} />
                <ThemedText style={{ marginTop: 10 }}>{t('loadingApps')}</ThemedText>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <ThemedText type="title">{t('protectedApps')}</ThemedText>
            </View>

            {/* Stats */}
            <View style={[styles.statsCard, { backgroundColor: colors.tint }]}>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{protectedApps.length}</Text>
                    <Text style={styles.statLabel}>{t('protected')}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{apps.length}</Text>
                    <Text style={styles.statLabel}>{t('total')}</Text>
                </View>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name="search" size={20} color={colors.textSecondary} />
                <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    placeholder={t('searchPlaceholder')}
                    placeholderTextColor={colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                )}
            </View>

            {/* Permission Warning */}
            {apps.length === 0 && !loading && (
                <View style={[styles.warningCard, { backgroundColor: '#FFF3CD', borderColor: '#FFA500' }]}>
                    <Ionicons name="warning" size={24} color="#856404" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={{ color: '#856404', fontWeight: 'bold' }}>{t('appListEmpty')}</Text>
                        <Text style={{ color: '#856404', fontSize: 12 }}>{t('usagePermissionHint')}</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.permissionBtn, { backgroundColor: '#FFA500' }]}
                        onPress={() => AppMonitor.requestPermission()}
                    >
                        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 12 }}>{t('permissionGrant')}</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Apps List */}
            <FlatList
                data={[...protectedAppsList, ...unprotectedAppsList]}
                keyExtractor={(item) => item.package}
                renderItem={renderAppItem}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.tint]} />
                }
                ListHeaderComponent={
                    protectedAppsList.length > 0 ? (
                        <View style={styles.sectionHeader}>
                            <Ionicons name="shield-checkmark" size={16} color={colors.tint} />
                            <ThemedText style={{ marginLeft: 5, fontWeight: '600' }}>{t('protectedAppsTitle')} ({protectedAppsList.length})</ThemedText>
                        </View>
                    ) : null
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="apps-outline" size={48} color={colors.textSecondary} />
                        <ThemedText style={{ textAlign: 'center', marginTop: 10, color: colors.textSecondary }}>
                            {t('noAppsFound')}
                        </ThemedText>
                    </View>
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 60
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center'
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 15,
        gap: 15
    },
    backBtn: {
        padding: 5
    },
    statsCard: {
        flexDirection: 'row',
        marginHorizontal: 20,
        borderRadius: 12,
        padding: 15,
        marginBottom: 15
    },
    statItem: {
        flex: 1,
        alignItems: 'center'
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white'
    },
    statLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)'
    },
    statDivider: {
        width: 1,
        backgroundColor: 'rgba(255,255,255,0.3)'
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 15,
        gap: 10
    },
    searchInput: {
        flex: 1,
        fontSize: 16
    },
    warningCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        padding: 15,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 15
    },
    permissionBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 6
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 20
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        marginTop: 5
    },
    appItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 8
    },
    appInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 10
    },
    appIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center'
    },
    appTexts: {
        flex: 1,
        marginLeft: 12
    },
    appName: {
        fontSize: 15,
        fontWeight: '600'
    },
    packageName: {
        fontSize: 11,
        marginTop: 2
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 40
    }
});
