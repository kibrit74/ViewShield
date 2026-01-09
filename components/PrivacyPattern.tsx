
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

interface PrivacyPatternProps {
    opacity: number;
    color?: string;
    type?: 'lines' | 'dots' | 'grid' | 'solid';
}

const PrivacyPattern: React.FC<PrivacyPatternProps> = ({ opacity, color = '#000', type = 'lines' }) => {
    if (opacity <= 0.05) return null;

    if (type === 'solid') {
        return <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: opacity * 0.8 }]} pointerEvents="none" />;
    }

    const renderPattern = () => {
        switch (type) {
            case 'dots':
                return (
                    <Pattern id="dots-pattern" patternUnits="userSpaceOnUse" width="6" height="6">
                        <Path d="M3 3h.01" stroke={color} strokeWidth="2" strokeLinecap="round" />
                    </Pattern>
                );
            case 'grid':
                return (
                    <Pattern id="grid-pattern" patternUnits="userSpaceOnUse" width="8" height="8">
                        <Path d="M0 0h8M0 0v8" stroke={color} strokeWidth="0.5" />
                    </Pattern>
                );
            case 'lines':
            default:
                return (
                    <Pattern id="line-pattern" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
                        <Path d="M0 4L4 0M-1 1L1 -1M3 5L5 3" stroke={color} strokeWidth="1" />
                    </Pattern>
                );
        }
    };

    const patternId = type === 'dots' ? 'dots-pattern' : type === 'grid' ? 'grid-pattern' : 'line-pattern';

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
