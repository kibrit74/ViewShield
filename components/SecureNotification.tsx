import { BlurView } from 'expo-blur';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useLocalization } from '../hooks/use-localization';
import ViewShieldEngine from '../src/services/ViewShieldEngine';

const NOTIFICATION_HEIGHT = 80;

export const SecureNotification = ({ visible, title, message, onClose }: { visible: boolean, title: string, message: string, onClose: () => void }) => {
    const [isBlurred, setIsBlurred] = useState(true);
    const blurIntensity = useSharedValue(20);
    const { t } = useLocalization();

    useEffect(() => {
        if (!visible) return;

        // Check initial state
        checkPrivacy();

        // Listen for updates
        const handleUpdate = (data: any) => {
            checkPrivacy(data);
        };

        ViewShieldEngine.on('angleUpdate', handleUpdate);

        return () => {
            ViewShieldEngine.off('angleUpdate', handleUpdate);
        };
    }, [visible]);

    const checkPrivacy = (data?: any) => {
        // If raw accelerometer Z > 0.9 (Flat), BLUR.
        const context = data?.aiContext || 'UNKNOWN';
        let shouldBlur = true;

        if (context === 'READING' || context === 'HOLDING' || context === 'WALKING') {
            shouldBlur = false;
        } else if (context === 'TABLE' || context === 'BED' || context === 'UNKNOWN') {
            // If flat, keep blurred
            shouldBlur = true;
        }

        // Fallback: Check angle directly if available
        if (data?.angle > 30) shouldBlur = false; // Tilted up

        setIsBlurred(shouldBlur);
        blurIntensity.value = withTiming(shouldBlur ? 15 : 0, { duration: 300 });
    };

    const blurOpacity = useAnimatedStyle(() => ({
        opacity: blurIntensity.value > 0 ? 1 : 0
    }));

    if (!visible) return null;

    return (
        <Animated.View exiting={FadeOutUp} entering={FadeInUp} style={styles.container}>
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.appName}>ViewShield</Text>
                    <Text style={styles.time}>{t('now')}</Text>
                </View>

                {/* Clear Content Layer */}
                <View style={styles.body}>
                    <Text style={styles.title}>{title || t('secureNotificationTitle')}</Text>
                    <Text style={styles.message}>{message || t('secureNotificationMessage')}</Text>
                </View>

                {/* Blur Layer */}
                <Animated.View style={[StyleSheet.absoluteFill, styles.blurContainer, blurOpacity]}>
                    <BlurView intensity={20} tint="light" style={StyleSheet.absoluteFill} />
                    <View style={styles.lockIconContainer}>
                        <Text style={{ fontSize: 24 }}>🔒</Text>
                        <Text style={styles.secureText}>{t('liftToReveal')}</Text>
                    </View>
                </Animated.View>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={{ color: '#999' }}>✕</Text>
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 50,
        left: 20,
        right: 20,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 8,
        zIndex: 99999,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)'
    },
    content: {
        padding: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    appName: {
        fontSize: 11,
        color: '#666',
        fontWeight: '600',
        textTransform: 'uppercase'
    },
    time: {
        fontSize: 11,
        color: '#999',
    },
    body: {
        gap: 4
    },
    title: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#000'
    },
    message: {
        fontSize: 14,
        color: '#333',
        lineHeight: 20
    },
    blurContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.4)'
    },
    lockIconContainer: {
        alignItems: 'center',
        gap: 4
    },
    secureText: {
        fontSize: 12,
        color: '#333',
        fontWeight: '600',
        marginTop: 4
    },
    closeBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        padding: 5
    }
});
