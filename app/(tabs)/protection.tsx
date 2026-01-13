import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../../components/themed-text';
import { ThemedView } from '../../components/themed-view';
import { useLocalization } from '../../hooks/use-localization';
import { useTheme } from '../../hooks/use-theme';
import AppDetection from '../../src/services/AppDetection';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

export default function ProtectionListScreen() {
    const [apps, setApps] = useState<string[]>([]);
    const [inputText, setInputText] = useState('');

    // Auto-detect related
    const [detectedApps, setDetectedApps] = useState<{ name: string, pkg: string }[]>([]);

    const router = useRouter();
    const { t } = useLocalization();
    const { colors } = useTheme();

    useEffect(() => {
        loadApps();
        detectPotentialApps();
    }, []);

    const loadApps = () => {
        const list = ViewShieldEngine.getProtectedApps();
        setApps(list);
    };

    const detectPotentialApps = async () => {
        const potential = await AppDetection.detectInstalledApps();
        setDetectedApps(potential);
    }

    const handleAdd = async (pkgName: string) => {
        if (!pkgName) return;
        const success = await ViewShieldEngine.addProtectedApp(pkgName);
        if (success) {
            setInputText('');
            loadApps();
        } else {
            Alert.alert("Hata", "Bu uygulama zaten listede veya eklenemedi.");
        }
    };

    const handleRemove = async (pkgName: string) => {
        await ViewShieldEngine.removeProtectedApp(pkgName);
        loadApps();
    };

    return (
        <ThemedView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <ThemedText type="title">{t('protectedApps')}</ThemedText>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ThemedText style={styles.label}>{t('addApp')}</ThemedText>
                <View style={styles.inputRow}>
                    <TextInput
                        style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                        placeholder="com.example.app"
                        placeholderTextColor={colors.icon}
                        value={inputText}
                        onChangeText={setInputText}
                    />
                    <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.tint }]} onPress={() => handleAdd(inputText)}>
                        <Ionicons name="add" size={24} color="white" />
                    </TouchableOpacity>
                </View>

                {/* Quick Add Suggestions */}
                <View style={styles.detectedRow}>
                    {detectedApps.map(app => (
                        <TouchableOpacity
                            key={app.pkg}
                            style={{ marginHorizontal: 5, padding: 5, backgroundColor: '#eee', borderRadius: 5 }}
                            onPress={() => {
                                handleAdd(app.pkg);
                                loadApps();
                            }}
                        >
                            <Text style={{ color: 'black', fontSize: 12 }}>{app.name}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <FlatList
                data={apps}
                keyExtractor={(item) => item}
                renderItem={({ item }) => (
                    <View style={[styles.item, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <Text style={[styles.pkgName, { color: colors.text }]}>{item}</Text>
                        <TouchableOpacity onPress={() => handleRemove(item)}>
                            <Ionicons name="trash-outline" size={20} color="#FF453A" />
                        </TouchableOpacity>
                    </View>
                )}
                ListEmptyComponent={
                    <Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: 20 }}>
                        Henüz korunan uygulama yok.
                    </Text>
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, paddingTop: 60 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 15 },
    backBtn: { padding: 5 },
    card: { padding: 15, borderRadius: 12, marginBottom: 20, borderWidth: 1 },
    label: { marginBottom: 10, fontSize: 14, fontWeight: '600' },
    inputRow: { flexDirection: 'row', gap: 10 },
    input: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 10 },
    addBtn: { width: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
    detectedRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    item: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
    pkgName: { fontSize: 16 }
});
