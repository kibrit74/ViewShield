import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg';

import type { PatternType } from '../src/types';

// Create Animated SVG Components
const AnimatedPattern = Animated.createAnimatedComponent(Pattern);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

interface PrivacyPatternProps {
    opacity: number;
    color?: string;
    type?: PatternType;
}

const PrivacyPattern: React.FC<PrivacyPatternProps> = ({ opacity, color = '#000', type = 'lines' }) => {
    // Animation Shared Values
    const progress = useSharedValue(0);
    const jitterX = useSharedValue(0);
    const jitterY = useSharedValue(0);

    useEffect(() => {
        // Continuous loop 0 -> 1
        progress.value = withRepeat(
            withTiming(1, { duration: 2000, easing: Easing.linear }),
            -1,
            false
        );

        // Jitter loop for Noise/Glitch
        jitterX.value = withRepeat(
            withTiming(10, { duration: 100, easing: Easing.inOut(Easing.quad) }),
            -1,
            true
        );
        jitterY.value = withRepeat(
            withTiming(5, { duration: 150, easing: Easing.inOut(Easing.cubic) }),
            -1,
            true
        );
    }, []);

    if (opacity <= 0.05) return null;

    // Generate dense random text for obfuscation
    const randomText = useMemo(() => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}[]|:;"<>,.?/~`';
        return Array(5).fill('').map(() =>
            Array(30).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('')
        );
    }, []);

    // Animated Props
    const linePatternProps = useAnimatedProps(() => {
        // Scroll diagonally
        return {
            x: progress.value * 20,
            y: progress.value * 0, // Just horizontal shift looks like flow
        };
    });

    const noisePatternProps = useAnimatedProps(() => {
        // Random jitter
        // Reanimated works best with deterministic math, so we simulate random with fast ping-pong
        return {
            x: jitterX.value,
            y: jitterY.value,
        };
    });

    const glitchPatternProps = useAnimatedProps(() => {
        return {
            x: jitterX.value * 2, // More aggression
        };
    });

    const renderPattern = () => {
        switch (type) {
            case 'text':
                return (
                    // Text doesn't animate much to stay readable as a pattern, just static high density
                    <Pattern id="text-pattern" patternUnits="userSpaceOnUse" width="160" height="60" patternTransform="rotate(-10)">
                        {randomText.map((line, index) => (
                            <SvgText
                                key={index}
                                x="0"
                                y={15 + (index * 10)}
                                fontSize="8"
                                fontWeight="900"
                                fill={color}
                                opacity="1"
                                letterSpacing="-0.5"
                                fontFamily="monospace"
                            >
                                {line}
                            </SvgText>
                        ))}
                    </Pattern>
                );
            case 'noise':
                return (
                    <AnimatedPattern id="noise-pattern" patternUnits="userSpaceOnUse" width="6" height="6" animatedProps={noisePatternProps}>
                        <Rect x="0" y="0" width="2" height="2" fill={color} opacity="1" />
                        <Rect x="3" y="1" width="2" height="1" fill={color} opacity="1" />
                        <Rect x="1" y="4" width="2" height="2" fill={color} opacity="1" />
                        <Rect x="4" y="3" width="1" height="3" fill={color} opacity="1" />
                        <Circle cx="3" cy="3" r="1.5" fill={color} opacity="0.8" />
                    </AnimatedPattern>
                );
            case 'glitch':
                return (
                    <AnimatedPattern id="glitch-pattern" patternUnits="userSpaceOnUse" width="10" height="20" animatedProps={glitchPatternProps}>
                        <Path d="M0 2h10M0 5h10M0 12h10M0 18h10" stroke={color} strokeWidth="0.5" opacity="0.6" />
                        <Rect x="2" y="4" width="6" height="2" fill={color} opacity="1" />
                        <Rect x="0" y="14" width="4" height="3" fill={color} opacity="1" />
                        <Rect x="6" y="10" width="3" height="1" fill={color} opacity="1" />
                    </AnimatedPattern>
                );
            case 'lines':
            default:
                return (
                    <AnimatedPattern id="line-pattern" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(45)" animatedProps={linePatternProps}>
                        {/* Double width logic for seamless loop */}
                        <Path d="M0 0h12" stroke={color} strokeWidth="3.5" />
                        <Path d="M3 0v12" stroke={color} strokeWidth="1" opacity="0.8" />
                    </AnimatedPattern>
                );
        }
    };

    const patternId = type === 'noise' ? 'noise-pattern' : type === 'glitch' ? 'glitch-pattern' : type === 'text' ? 'text-pattern' : 'line-pattern';

    return (
        <View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents="none">
            <Svg height="100%" width="100%">
                <Defs>
                    {renderPattern()}
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${patternId})`} />
            </Svg>
        </View>
    );
};

export default PrivacyPattern;
