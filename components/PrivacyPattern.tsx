
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg';

import type { PatternType } from '../src/types';

interface PrivacyPatternProps {
    opacity: number;
    color?: string;
    type?: PatternType;
}

const PrivacyPattern: React.FC<PrivacyPatternProps> = ({ opacity, color = '#000', type = 'lines' }) => {
    if (opacity <= 0.05) return null;

    // Generate dense random text for obfuscation
    const randomText = useMemo(() => {
        // Mix of uppercase, numbers, and special chars for maximum noise
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+{}[]|:;"<>,.?/~`';
        // Create 4 lines of text
        return Array(5).fill('').map(() =>
            Array(30).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join('')
        );
    }, []);

    const renderPattern = () => {
        switch (type) {
            case 'text':
                // High-density ciphertext pattern
                return (
                    <Pattern id="text-pattern" patternUnits="userSpaceOnUse" width="160" height="60" patternTransform="rotate(-10)">
                        {randomText.map((line, index) => (
                            <SvgText
                                key={index}
                                x="0"
                                y={15 + (index * 10)}
                                fontSize="8"
                                fontWeight="900"
                                fill={color}
                                opacity="0.9"
                                letterSpacing="-0.5"
                                fontFamily="monospace"
                            >
                                {line}
                            </SvgText>
                        ))}
                    </Pattern>
                );
            case 'noise':
                // High-frequency static noise (TV Static style)
                return (
                    <Pattern id="noise-pattern" patternUnits="userSpaceOnUse" width="6" height="6">
                        <Rect x="0" y="0" width="2" height="2" fill={color} opacity="0.9" />
                        <Rect x="3" y="1" width="2" height="1" fill={color} opacity="0.6" />
                        <Rect x="1" y="4" width="2" height="2" fill={color} opacity="0.8" />
                        <Rect x="4" y="3" width="1" height="3" fill={color} opacity="0.7" />
                        <Circle cx="3" cy="3" r="1.5" fill={color} opacity="0.5" />
                    </Pattern>
                );
            case 'glitch':
                // Cyberpunk style glitch lines
                return (
                    <Pattern id="glitch-pattern" patternUnits="userSpaceOnUse" width="10" height="20">
                        {/* Horizontal scanlines */}
                        <Path d="M0 2h10M0 5h10M0 12h10M0 18h10" stroke={color} strokeWidth="0.5" opacity="0.6" />
                        {/* Thick block cuts */}
                        <Rect x="2" y="4" width="6" height="2" fill={color} opacity="0.8" />
                        <Rect x="0" y="14" width="4" height="3" fill={color} opacity="0.9" />
                        <Rect x="6" y="10" width="3" height="1" fill={color} opacity="0.7" />
                    </Pattern>
                );
            case 'lines':
            default:
                // Micro-louver mesh (Cross-hatch)
                return (
                    <Pattern id="line-pattern" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                        <Path d="M0 0h6" stroke={color} strokeWidth="2.5" />
                        <Path d="M3 0v6" stroke={color} strokeWidth="0.5" opacity="0.4" />
                    </Pattern>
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
