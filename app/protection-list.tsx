import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { useTheme } from '../hooks/use-theme';
import AppMonitor from '../modules/app-monitor';
import AppDetection from '../src/services/AppDetection';

export default function ProtectionListScreen() {
    const router = useRouter();
    const { colors } = useTheme();
    const [apps, setApps] = useState<string[]>([]);
    const [newPackage, setNewPackage] = useState('');
    const [currentDetected, setCurrentDetected] = useState<string | null>(null);

    useEffect(() => {
        loadApps();
        // Poll for current app to help user identify package names
        const interval = setInterval(() => {
            const current = AppMonitor.getCurrentApp();
            if (current) setCurrentDetected(current);
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    const loadApps = () => {
        setApps([...AppDetection.getProtectedApps()]);
    };

    const handleAdd = () => {
        if (newPackage.trim()) {
            AppDetection.addProtectedApp(newPackage.trim());
            setNewPackage('');
            loadApps();
        }
    };

    const handleAddDetected = () => {
        if (currentDetected) {
            AppDetection.addProtectedApp(currentDetected);
            loadApps();
        }
    };

    const handleRemove = (pkg: string) => {
        AppDetection.removeProtectedApp(pkg);
        loadApps();
    };

    return (
        <ThemedView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <ThemedText type="subtitle">Korunan Uygulamalar</ThemedText>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card }]}>
                <ThemedText style={styles.label}>Paket Adı Ekle:</ThemedText>
                <View style={styles.inputRow}>
                    <TextInput
                        style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                        value={newPackage}
                        onChangeText={setNewPackage}
                        placeholder="com.example.app"
                        placeholderTextColor={colors.textSecondary}
                    />
                    <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.tint }]} onPress={handleAdd}>
                        <Ionicons name="add" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>

                {currentDetected && (
                    <View style={styles.detectedRow}>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Şu an açık: {currentDetected}</Text>
                        <TouchableOpacity onPress={handleAddDetected}>
                            <Text style={{ color: colors.tint, fontWeight: 'bold', marginLeft: 10 }}>EKLE</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Quick Add Section */}
            <View style={{ marginBottom: 20 }}>
                <ThemedText style={[styles.label, { fontSize: 13, color: colors.textSecondary }]}>Sık Kullanılanlar:</ThemedText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {[
                        { name: 'WhatsApp', pkg: 'com.whatsapp' },
                        { name: 'Instagram', pkg: 'com.instagram.android' },
                        { name: 'Twitter', pkg: 'com.twitter.android' },
                        { name: 'Galeri', pkg: 'com.sec.android.gallery3d' }, // Samsung Gallery example
                        { name: 'Fotoğraflar', pkg: 'com.google.android.apps.photos' },
                        { name: 'Banka (Genel)', pkg: 'com.ziraat.ziraatmobil' }, // Example bank
                    ].map((app) => (
                        <TouchableOpacity
                            key={app.pkg}
                            style={{
                                backgroundColor: colors.card,
                                borderWidth: 1,
                                borderColor: colors.border,
                                paddingVertical: 6,
                                paddingHorizontal: 12,
                                borderRadius: 16
                            }}
                            onPress={() => {
                                AppDetection.addProtectedApp(app.pkg);
                                loadApps();
                            }}
                        >
                            <Text style={{ color: colors.text, fontSize: 12 }}>{app.name}</Text>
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
    card: { padding: 15, borderRadius: 12, marginBottom: 20 },
    label: { marginBottom: 10, fontSize: 14, fontWeight: '600' },
    inputRow: { flexDirection: 'row', gap: 10 },
    input: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 10 },
    addBtn: { width: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
    detectedRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    item: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
    pkgName: { fontSize: 16 }
});
