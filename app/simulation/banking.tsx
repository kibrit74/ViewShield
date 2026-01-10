
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../hooks/use-theme';

export default function BankingSimulation() {
    const router = useRouter();
    const { colors, theme } = useTheme();

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar style="light" />

            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme === 'dark' ? '#1e3a8a' : '#1E3A8A' }]}>
                <View style={styles.topBar}>
                    <TouchableOpacity onPress={() => router.back()}>
                        <Text style={styles.backText}>{'< Çıkış'}</Text>
                    </TouchableOpacity>
                    <Text style={styles.bankName}>GÜVEN BANK</Text>
                    <View style={{ width: 40 }} />
                </View>

                <Text style={styles.welcomeText}>Merhaba, Ahmet Yılmaz</Text>
                <Text style={styles.balanceLabel}>Toplam Varlıklarım</Text>
                <Text style={styles.balanceAmount}>₺ 1,245,502.50</Text>
            </View>

            {/* Buttons */}
            <View style={styles.actionContainer}>
                <View style={[styles.actionButton, { backgroundColor: colors.card }]}>
                    <Text style={[styles.actionText, { color: colors.primary }]}>Para Transferi</Text>
                </View>
                <View style={[styles.actionButton, { backgroundColor: colors.card }]}>
                    <Text style={[styles.actionText, { color: colors.primary }]}>Ödemeler</Text>
                </View>
                <View style={[styles.actionButton, { backgroundColor: colors.card }]}>
                    <Text style={[styles.actionText, { color: colors.primary }]}>Krediler</Text>
                </View>
            </View>

            {/* Transactions */}
            <ScrollView style={styles.transactions}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Son İşlemler</Text>

                <View style={[styles.transItem, { backgroundColor: colors.card }]}>
                    <View>
                        <Text style={[styles.transTitle, { color: colors.text }]}>Market Alışverişi</Text>
                        <Text style={[styles.transDate, { color: colors.textSecondary }]}>Bugün, 14:30</Text>
                    </View>
                    <Text style={[styles.transAmount, styles.negative]}>- 1,250.00 TL</Text>
                </View>

                <View style={[styles.transItem, { backgroundColor: colors.card }]}>
                    <View>
                        <Text style={[styles.transTitle, { color: colors.text }]}>Maaş Ödemesi</Text>
                        <Text style={[styles.transDate, { color: colors.textSecondary }]}>Dün, 09:00</Text>
                    </View>
                    <Text style={[styles.transAmount, styles.positive]}>+ 85,000.00 TL</Text>
                </View>

                <View style={[styles.transItem, { backgroundColor: colors.card }]}>
                    <View>
                        <Text style={[styles.transTitle, { color: colors.text }]}>Kira Geliri</Text>
                        <Text style={[styles.transDate, { color: colors.textSecondary }]}>05 Ocak</Text>
                    </View>
                    <Text style={[styles.transAmount, styles.positive]}>+ 42,000.00 TL</Text>
                </View>

                <View style={[styles.transItem, { backgroundColor: colors.card }]}>
                    <View>
                        <Text style={[styles.transTitle, { color: colors.text }]}>Kredi Kartı Borcu</Text>
                        <Text style={[styles.transDate, { color: colors.textSecondary }]}>03 Ocak</Text>
                    </View>
                    <Text style={[styles.transAmount, styles.negative]}>- 34,500.00 TL</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f7fa',
    },
    header: {
        backgroundColor: '#1E3A8A', // Dark Blue
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 25,
        borderBottomRightRadius: 30,
        borderBottomLeftRadius: 30,
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
    },
    backText: {
        color: '#fff',
        fontSize: 16,
    },
    bankName: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 18,
    },
    welcomeText: {
        color: '#BFDBFE',
        fontSize: 16,
        marginBottom: 5,
    },
    balanceLabel: {
        color: '#ddd',
        fontSize: 14,
    },
    balanceAmount: {
        color: '#fff',
        fontSize: 36,
        fontWeight: 'bold',
        marginTop: 5,
    },
    actionContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: -25,
        paddingHorizontal: 20,
    },
    actionButton: {
        backgroundColor: '#fff',
        paddingVertical: 15,
        paddingHorizontal: 15,
        borderRadius: 15,
        width: '30%',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    actionText: {
        color: '#1E3A8A',
        fontWeight: '600',
        fontSize: 12,
    },
    transactions: {
        flex: 1,
        paddingHorizontal: 25,
        marginTop: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 15,
    },
    transItem: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    transTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    transDate: {
        fontSize: 13,
        color: '#888',
        marginTop: 2,
    },
    transAmount: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    positive: {
        color: '#10B981',
    },
    negative: {
        color: '#EF4444',
    },
});
