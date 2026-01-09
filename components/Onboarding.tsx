import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalization } from '../hooks/use-localization';

const { width, height } = Dimensions.get('window');

interface OnboardingScreenProps {
    onComplete: () => void;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
    const [currentSlide, setCurrentSlide] = useState(0);
    const router = useRouter();
    const { t } = useLocalization();

    // Dynamic slides using localized strings
    const slides = [
        {
            id: 1,
            emoji: '🛡️',
            title: t('onboardingWelcome'),
            description: t('onboardingWelcomeDesc'),
        },
        {
            id: 2,
            emoji: '📐',
            title: t('onboardingAngle'),
            description: t('onboardingAngleDesc'),
        },
        {
            id: 3,
            emoji: '⚡',
            title: t('onboardingTouch'),
            description: t('onboardingTouchDesc'),
        },
    ];

    const handleNext = async () => {
        if (currentSlide < slides.length - 1) {
            setCurrentSlide(currentSlide + 1);
        } else {
            await AsyncStorage.setItem('viewShield_onboarding_complete', 'true');
            onComplete();
        }
    };

    const handleSkip = async () => {
        await AsyncStorage.setItem('viewShield_onboarding_complete', 'true');
        onComplete();
    };

    const slide = slides[currentSlide];

    return (
        <LinearGradient
            colors={['#0f2027', '#203a43', '#2c5364']}
            style={styles.container}
        >
            {/* Skip Button */}
            <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
                <Text style={styles.skipText}>{t('skip')}</Text>
            </TouchableOpacity>

            {/* Content */}
            <View style={styles.content}>
                <Text style={styles.emoji}>{slide.emoji}</Text>
                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.description}>{slide.description}</Text>
            </View>

            {/* Pagination */}
            <View style={styles.pagination}>
                {slides.map((_, index) => (
                    <View
                        key={index}
                        style={[
                            styles.dot,
                            index === currentSlide ? styles.dotActive : styles.dotInactive,
                        ]}
                    />
                ))}
            </View>

            {/* Next Button */}
            <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
                <Text style={styles.nextText}>
                    {currentSlide === slides.length - 1 ? t('start') : t('next')}
                </Text>
            </TouchableOpacity>
        </LinearGradient>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 60,
        paddingBottom: 40,
        paddingHorizontal: 30,
    },
    skipBtn: {
        alignSelf: 'flex-end',
    },
    skipText: {
        color: '#aaa',
        fontSize: 16,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emoji: {
        fontSize: 80,
        marginBottom: 30,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 20,
    },
    description: {
        fontSize: 18,
        color: '#ccc',
        textAlign: 'center',
        lineHeight: 26,
        paddingHorizontal: 20,
    },
    pagination: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 30,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginHorizontal: 5,
    },
    dotActive: {
        backgroundColor: '#4ADE80',
    },
    dotInactive: {
        backgroundColor: '#555',
    },
    nextBtn: {
        backgroundColor: '#4ADE80',
        paddingVertical: 16,
        borderRadius: 30,
        alignItems: 'center',
    },
    nextText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
