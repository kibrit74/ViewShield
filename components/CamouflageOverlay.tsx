import React, { useEffect, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ViewShieldEngine from '../src/services/ViewShieldEngine';
import type { CamouflageType } from '../src/types';

const { width, height } = Dimensions.get('window');

const CamouflageOverlay: React.FC = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [type, setType] = useState<CamouflageType>('black');

    useEffect(() => {
        // Initial state
        setIsVisible(ViewShieldEngine.isCamouflageActive());
        setType(ViewShieldEngine.getCamouflageType());

        const handleActiveChange = (active: boolean) => setIsVisible(active);
        const handleTypeChange = (newType: CamouflageType) => setType(newType);

        ViewShieldEngine.on('camouflageActiveChange', handleActiveChange as any);
        ViewShieldEngine.on('camouflageTypeChange', handleTypeChange as any);

        return () => {
            ViewShieldEngine.off('camouflageActiveChange', handleActiveChange as any);
            ViewShieldEngine.off('camouflageTypeChange', handleTypeChange as any);
        };
    }, []);

    const handleDismiss = () => {
        ViewShieldEngine.setCamouflageActive(false);
    };

    if (!isVisible) return null;

    const renderContent = () => {
        switch (type) {
            case 'spreadsheet':
                return <SpreadsheetMock />;
            case 'reader':
                return <ReaderMock />;
            case 'browser':
                return <BrowserMock />;
            case 'calculator':
                return <CalculatorMock />;
            case 'black':
            default:
                return <View style={styles.blackScreen} />;
        }
    };

    return (
        <TouchableOpacity
            style={styles.container}
            activeOpacity={1}
            onPress={handleDismiss}
        >
            {renderContent()}
            <Text style={styles.dismissHint}>Çıkmak için dokunun</Text>
        </TouchableOpacity>
    );
};

const SpreadsheetMock = () => (
    <View style={styles.mockContainer}>
        <View style={styles.spreadsheetHeader}>
            <View style={[styles.cell, { width: 40, backgroundColor: '#eee' }]} />
            <Text style={[styles.cell, styles.headerCell]}>A</Text>
            <Text style={[styles.cell, styles.headerCell]}>B</Text>
            <Text style={[styles.cell, styles.headerCell]}>C</Text>
        </View>
        {[...Array(20)].map((_, i) => (
            <View key={i} style={styles.spreadsheetRow}>
                <Text style={[styles.cell, { width: 40, backgroundColor: '#eee', textAlign: 'center' }]}>{i + 1}</Text>
                <View style={styles.cell} />
                <View style={styles.cell} />
                <View style={styles.cell} />
            </View>
        ))}
    </View>
);

const ReaderMock = () => (
    <View style={[styles.mockContainer, { padding: 20, backgroundColor: '#fdf6e3' }]}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#333' }}>Chapter 1</Text>
        <Text style={{ fontSize: 16, lineHeight: 24, color: '#333', textAlign: 'justify' }}>
            It was a bright cold day in April, and the clocks were striking thirteen. Winston Smith, his chin nuzzled into his breast in an effort to escape the vile wind, slipped quickly through the glass doors of Victory Mansions, though not quickly enough to prevent a swirl of gritty dust from entering along with him.
            {"\n\n"}
            The hallway smelt of boiled cabbage and old rag mats. At one end of it a coloured poster, too large for indoor display, had been tacked to the wall. It depicted simply an enormous face, more than a metre wide: the face of a man of about forty-five, with a heavy black moustache and ruggedly handsome features.
        </Text>
    </View>
);

const BrowserMock = () => (
    <View style={[styles.mockContainer, { backgroundColor: '#fff' }]}>
        <View style={{ height: 50, backgroundColor: '#f0f0f0', borderBottomWidth: 1, borderColor: '#ddd', padding: 10, justifyContent: 'center' }}>
            <View style={{ height: 30, backgroundColor: '#fff', borderRadius: 15, paddingHorizontal: 15, justifyContent: 'center' }}>
                <Text style={{ color: '#333' }}>google.com</Text>
            </View>
        </View>
        <ScrollView style={{ flex: 1 }}>
            <View style={{ padding: 20 }}>
                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#1a0dab' }}>Son Dakika Haberler</Text>
                <Text style={{ color: '#545454', marginBottom: 20 }}>1 saat önce — Ekonomi dünyasında önemli gelişmeler yaşanıyor. Piyasalar güne hızlı başladı. Uzmanlar, önümüzdeki günlerde yaşanacak hareketliliğe dikkat çekiyor.</Text>

                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#1a0dab' }}>Hava Durumu</Text>
                <Text style={{ color: '#545454', marginBottom: 20 }}>İstanbul'da bugün hava güneşli, 25 derece. Hafta sonu yağış bekleniyor. Şemsiyelerinizi yanınıza almayı unutmayın.</Text>

                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#1a0dab' }}>Teknoloji Dünyası</Text>
                <Text style={{ color: '#545454', marginBottom: 20 }}>Yapay zeka teknolojileri günlük hayatımızı değiştirmeye devam ediyor. Yeni çıkan modeller, insan benzeri metin üretme kapasitesine sahip. Geliştiriciler, bu teknolojilerin etik kullanımı konusunu tartışıyor.</Text>

                <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#1a0dab' }}>Spor Kulüpleri</Text>
                <Text style={{ color: '#545454', marginBottom: 20 }}>Ligde heyecan dorukta. Şampiyonluk yarışı son haftalara girerken kızışıyor. Derbi maçı öncesi nefesler tutuldu.</Text>

                <View style={{ height: 200 }} />
            </View>
        </ScrollView>
    </View>
);

const CalculatorMock = () => {
    const [display, setDisplay] = useState('0');

    const handlePress = (char: string) => {
        setDisplay(prev => {
            if (char === 'C') return '0';
            if (char === '=') {
                try {
                    // Safe eval alternative or simple logic could go here, 
                    // for camouflage mostly random numbers or simple append is enough,
                    // but let's make it look real.
                    return prev.length > 0 ? (eval(prev) || 'Error').toString().slice(0, 10) : '0';
                } catch { return 'Error'; }
            }
            if (prev === '0' || prev === 'Error') return char;
            return (prev + char).slice(0, 12);
        });
    };

    const buttons = [
        ['C', '÷', '×', '⌫'],
        ['7', '8', '9', '-'],
        ['4', '5', '6', '+'],
        ['1', '2', '3', '='],
        ['0', '.', '', '']
    ];

    return (
        <View style={[styles.mockContainer, { backgroundColor: '#000', padding: 20, justifyContent: 'flex-end' }]}>
            <Text style={{ color: '#fff', fontSize: 60, textAlign: 'right', marginBottom: 20 }}>{display}</Text>
            {buttons.map((row, i) => (
                <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
                    {row.map((btn, j) => (
                        <TouchableOpacity
                            key={j}
                            onPress={() => btn && handlePress(btn)}
                            style={{
                                width: 70, height: 70,
                                backgroundColor: btn === '=' ? '#ff9f0a' : i === 0 ? '#a5a5a5' : '#333',
                                borderRadius: 35,
                                justifyContent: 'center', alignItems: 'center',
                                opacity: btn ? 1 : 0
                            }}
                            disabled={!btn}
                        >
                            <Text style={{ fontSize: 30, color: i === 0 && btn !== '=' ? '#000' : '#fff' }}>{btn}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject, // Covers entire screen including tabs
        backgroundColor: '#000',
        zIndex: 99999, // Super top layer
        elevation: 99999,
    },
    blackScreen: {
        flex: 1,
        backgroundColor: '#000',
    },
    mockContainer: {
        flex: 1,
        backgroundColor: '#fff',
        paddingTop: 40, // Safe area mock
    },
    dismissHint: {
        position: 'absolute',
        top: 50,
        left: 20,
        color: 'rgba(255,255,255,0.05)', // Almost invisible
        fontSize: 12,
    },
    // Spreadsheet styles
    spreadsheetHeader: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#ccc',
    },
    spreadsheetRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#eee',
    },
    cell: {
        flex: 1,
        height: 30,
        borderRightWidth: 1,
        borderColor: '#eee',
        justifyContent: 'center',
        paddingHorizontal: 5,
    },
    headerCell: {
        backgroundColor: '#eee',
        fontWeight: 'bold',
        textAlign: 'center',
        paddingTop: 5,
    }
});

export default CamouflageOverlay;
