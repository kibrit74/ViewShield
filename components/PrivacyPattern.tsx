
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

interface PrivacyPatternProps {
    opacity: number;
    color?: string;
}

const PrivacyPattern: React.FC<PrivacyPatternProps> = ({ opacity, color = '#000' }) => {
    if (opacity <= 0.05) return null;

    return (
        <View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents="none">
            <Svg height="100%" width="100%">
                <Defs>
                    <Pattern
                        id="stripe-pattern"
                        patternUnits="userSpaceOnUse"
                        width="4"
                        height="4"
                        patternTransform="rotate(45)"
                    >
                        <Path d="M0 4L4 0M-1 1L1 -1M3 5L5 3" stroke={color} strokeWidth="1" />
                    </Pattern>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#stripe-pattern)" />
            </Svg>
        </View>
    );
};

export default PrivacyPattern;
