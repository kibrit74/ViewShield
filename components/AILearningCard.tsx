import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface AILearningCardProps {
    learningDays?: number;
}

const AI_FIRST_USE_KEY = 'viewshield_ai_first_use';
const LEARNING_PERIOD_MS = 2 * 24 * 60 * 60 * 1000; // 2 gün

const AILearningCard: React.FC<AILearningCardProps> = ({ learningDays = 2 }) => {
    const [isLearning, setIsLearning] = useState(true);
    const [remainingHours, setRemainingHours] = useState(learningDays * 24);
    const [progress, setProgress] = useState(0);
    const pulseAnim = useState(new Animated.Value(1))[0];

    useEffect(() => {
        checkLearningStatus();
        startPulseAnimation();
    }, []);

    const startPulseAnimation = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.05,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    };

    const checkLearningStatus = async () => {
        try {
            let firstUse = await AsyncStorage.getItem(AI_FIRST_USE_KEY);

            if (!firstUse) {
                // İlk kullanım - tarihi kaydet
                const now = Date.now().toString();
                await AsyncStorage.setItem(AI_FIRST_USE_KEY, now);
                firstUse = now;
                console.log('[AILearningCard] First use recorded:', new Date(parseInt(now)).toISOString());
            }

            const firstUseTime = parseInt(firstUse);
            const elapsed = Date.now() - firstUseTime;
            const remaining = Math.max(0, LEARNING_PERIOD_MS - elapsed);

            if (remaining <= 0) {
                setIsLearning(false);
                setProgress(100);
                console.log('[AILearningCard] Learning period completed');
            } else {
                const hoursRemaining = Math.ceil(remaining / (60 * 60 * 1000));
                setRemainingHours(hoursRemaining);
                setProgress(Math.round((elapsed / LEARNING_PERIOD_MS) * 100));
                console.log(`[AILearningCard] Learning in progress: ${hoursRemaining}h remaining, ${Math.round((elapsed / LEARNING_PERIOD_MS) * 100)}% complete`);
            }
        } catch (e) {
            console.warn('[AILearningCard] Error checking status:', e);
        }
    };

    if (!isLearning) {
        return (
            <View style={styles.completedCard}>
                <MaterialIcons name="psychology" size={24} color="#4CAF50" />
                <View style={styles.textContainer}>
                    <Text style={styles.completedTitle}>AI Öğrenme Tamamlandı ✓</Text>
                    <Text style={styles.completedSubtitle}>Kullanım alışkanlıkların öğrenildi</Text>
                </View>
            </View>
        );
    }

    return (
        <Animated.View style={[styles.learningCard, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.iconContainer}>
                <MaterialIcons name="psychology" size={32} color="#2196F3" />
                <View style={styles.pulseDot} />
            </View>

            <View style={styles.contentContainer}>
                <Text style={styles.title}>🧠 AI Öğreniyor</Text>
                <Text style={styles.subtitle}>
                    Kullanım tarzını {learningDays} gün boyunca analiz ediyorum
                </Text>

                <View style={styles.progressContainer}>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${progress}%` }]} />
                    </View>
                    <Text style={styles.progressText}>{progress}%</Text>
                </View>

                <Text style={styles.remainingText}>
                    ⏱️ {remainingHours} saat kaldı
                </Text>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    learningCard: {
        backgroundColor: 'rgba(33, 150, 243, 0.1)',
        borderRadius: 16,
        padding: 16,
        marginHorizontal: 16,
        marginVertical: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(33, 150, 243, 0.3)',
    },
    completedCard: {
        backgroundColor: 'rgba(76, 175, 80, 0.1)',
        borderRadius: 16,
        padding: 16,
        marginHorizontal: 16,
        marginVertical: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(76, 175, 80, 0.3)',
    },
    iconContainer: {
        position: 'relative',
        marginRight: 12,
    },
    pulseDot: {
        position: 'absolute',
        top: -2,
        right: -2,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#4CAF50',
    },
    contentContainer: {
        flex: 1,
    },
    textContainer: {
        marginLeft: 12,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#2196F3',
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 13,
        color: '#666',
        marginBottom: 8,
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    progressBar: {
        flex: 1,
        height: 6,
        backgroundColor: 'rgba(33, 150, 243, 0.2)',
        borderRadius: 3,
        marginRight: 8,
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#2196F3',
        borderRadius: 3,
    },
    progressText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#2196F3',
    },
    remainingText: {
        fontSize: 12,
        color: '#888',
    },
    completedTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#4CAF50',
    },
    completedSubtitle: {
        fontSize: 12,
        color: '#666',
        marginTop: 2,
    },
});

export default AILearningCard;
