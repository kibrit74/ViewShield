import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

interface ScanlineProps {
    color: string;
}

const ScanlineOverlay: React.FC<ScanlineProps> = ({ color }) => {
    const progress = useSharedValue(0);

    useEffect(() => {
        progress.value = withRepeat(
            withTiming(1, { duration: 2000, easing: Easing.linear }),
            -1, // Infinite
            false // Do not reverse, restart from top
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            top: `${progress.value * 100}%`,
        };
    });

    return (
        <Animated.View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Animated.View
                style={[
                    styles.scanlineBar,
                    { backgroundColor: color },
                    animatedStyle
                ]}
            />
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    scanlineBar: {
        width: '100%',
        height: 50,
        position: 'absolute',
        opacity: 0.2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
    }
});

export default ScanlineOverlay;
