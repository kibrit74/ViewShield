import { BlurView } from 'expo-blur';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import PrivacyFilter from '../src/services/PrivacyFilter';
import ViewShieldEngine from '../src/services/ViewShieldEngine';
import PrivacyPattern from './PrivacyPattern';

// Smooth interpolation helper
const lerp = (current: number, target: number, factor: number) => {
  return current + (target - current) * factor;
};

const PrivacyOverlay: React.FC = () => {
  const [privacyState, setPrivacyState] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  const [displayOpacity, setDisplayOpacity] = useState(0);
  const [pattern, setPattern] = useState<'lines' | 'dots' | 'grid' | 'solid'>('lines');
  const targetOpacityRef = useRef(0);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    // Initialize pattern
    setPattern(ViewShieldEngine.getPattern());

    const handlePrivacyChange = (state: { left: number; right: number; top: number; bottom: number }) => {
      setPrivacyState(state);

      // Calculate target opacity
      const maxOpacity = Math.max(state.left, state.right, state.top, state.bottom);
      targetOpacityRef.current = maxOpacity;

      // IMMEDIATE RESET: If all values are 0, force display to 0 immediately
      if (maxOpacity === 0) {
        setDisplayOpacity(0);
      }
    };

    const handlePatternChange = (newPattern: 'lines' | 'dots' | 'grid' | 'solid') => {
      setPattern(newPattern);
    };

    PrivacyFilter.on('privacyChange', handlePrivacyChange);
    ViewShieldEngine.on('patternChange', handlePatternChange);

    // Smoothing loop - updates display opacity gradually
    const smoothingInterval = setInterval(() => {
      setDisplayOpacity(prev => {
        const target = targetOpacityRef.current;

        // If target is 0, decay faster (immediate feel when turning off)
        if (target === 0 && prev < 0.1) {
          return 0; // Snap to zero
        }

        // Use different speeds for increasing vs decreasing
        // Fast to show (0.3), faster to hide when target is 0 (0.25)
        const speed = target > prev ? 0.3 : (target === 0 ? 0.25 : 0.15);
        const newValue = lerp(prev, target, speed);

        // Snap to target if very close
        if (Math.abs(newValue - target) < 0.02) {
          return target;
        }
        return newValue;
      });
    }, 32); // ~30fps smoothing

    return () => {
      PrivacyFilter.off('privacyChange', handlePrivacyChange);
      ViewShieldEngine.off('patternChange', handlePatternChange);
      clearInterval(smoothingInterval);
    };
  }, []);

  // Use smoothed display opacity
  if (displayOpacity <= 0.08) return null;

  const intensity = displayOpacity * 100;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* 1. Full Screen Blur */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <BlurView intensity={intensity} style={StyleSheet.absoluteFill} tint="dark" />
      </View>

      {/* 2. Full Screen Pattern */}
      <PrivacyPattern opacity={displayOpacity * 0.9} type={pattern} />

      {/* 3. Full Screen Vignette */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: `rgba(0,0,0, ${displayOpacity * 0.85})` }
        ]}
        pointerEvents="none"
      />
    </View>
  );
};

export default PrivacyOverlay;
