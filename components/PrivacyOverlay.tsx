
import { BlurView } from 'expo-blur';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import PrivacyFilter from '../src/services/PrivacyFilter';
import ViewShieldEngine from '../src/services/ViewShieldEngine';
import type { PatternType } from '../src/types';
import PrivacyPattern from './PrivacyPattern';

// Create animated components to avoid inline style warnings
const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedBlurView = Animated.createAnimatedComponent(BlurView);

const PrivacyOverlay: React.FC = () => {
  // Shared Values for UI Thread performance
  const opacityValue = useSharedValue(0);
  const [pattern, setPattern] = useState<PatternType>('lines');
  const [panicActive, setPanicActive] = useState(false);
  const [patternColor, setPatternColor] = useState<string>('#000000');
  // We keep track of whether we should render at all to save resources
  const [shouldRender, setShouldRender] = useState(false);

  // Performance mode check (if needed later)
  const PERFORMANCE_MODE = false;

  useEffect(() => {
    // Initialize
    setPattern(ViewShieldEngine.getPattern());
    setPatternColor(ViewShieldEngine.getPatternColor());

    const handlePrivacyChange = (state: { left: number; right: number; top: number; bottom: number }) => {
      // Calculate max opacity for global smoothing logic
      const maxOpacity = Math.max(state.left, state.right, state.top, state.bottom);

      // Reanimated update (UI Thread)
      opacityValue.value = withTiming(maxOpacity, {
        duration: 150, // Slightly faster for responsiveness
        easing: Easing.linear
      });

      // Optimisation: Unmount content if fully transparent for a while
      if (maxOpacity > 0.05 && !shouldRender) {
        setShouldRender(true);
      } else if (maxOpacity === 0 && shouldRender) {
        // Delay unmount slightly to allow fade out
        setTimeout(() => {
          // Check if still 0 before unmounting (race condition check)
          if (opacityValue.value < 0.01) setShouldRender(false);
        }, 300);
      }
    };

    const handlePatternChange = (newPattern: any) => setPattern(newPattern);
    const handleColorChange = (newColor: any) => setPatternColor(newColor);

    const handleShake = (data: { panicMode: boolean }) => {
      if (data.panicMode) {
        setPanicActive(true);
        setTimeout(() => setPanicActive(false), 5000);
      }
    };

    // Subscriptions
    PrivacyFilter.on('privacyChange', handlePrivacyChange as any);
    ViewShieldEngine.on('patternChange', handlePatternChange as any);
    ViewShieldEngine.on('patternColorChange', handleColorChange as any);
    ViewShieldEngine.on('shakeDetected', handleShake as any);

    return () => {
      PrivacyFilter.off('privacyChange', handlePrivacyChange as any);
      ViewShieldEngine.off('patternChange', handlePatternChange as any);
      ViewShieldEngine.off('patternColorChange', handleColorChange as any);
      ViewShieldEngine.off('shakeDetected', handleShake as any);
    };
  }, [shouldRender]); // Re-bind if render state changes? No, deps should be empty ideally but setShouldRender is stable.

  // Animated Styles
  const containerStyle = useAnimatedStyle(() => {
    return {
      opacity: opacityValue.value,
    };
  });

  const blurStyle = useAnimatedStyle(() => {
    // Only blur if opacity is high enough to matter (mapped via interpolate)
    const opacity = interpolate(
      opacityValue.value,
      [0, 0.05, 1], // Start showing immediately after 0.05
      [0, 1, 1],    // Map 0.05 -> 1 (Max blur quickly)
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  // PANIC OVERLAY - Absolute Blackout (JS State is fine for this rare event)
  if (panicActive) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', zIndex: 9999 }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <PrivacyPattern opacity={0.2} type='text' color='#333' />
        </View>
      </View>
    );
  }

  // Optimization: Don't render anything if protection is effectively off
  if (!shouldRender && !panicActive) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Main Container with Opacity Control */}
      <AnimatedView style={[StyleSheet.absoluteFill, containerStyle]} pointerEvents="none">

        {/* 1. Base Dim Layer (Dark Background) */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }]} />

        {/* 2. Blur Layer (Conditional) */}
        {!PERFORMANCE_MODE && (
          <AnimatedBlurView
            intensity={50} // Fixed intensity, we fade the view instead
            style={[StyleSheet.absoluteFill, blurStyle]}
            tint="dark"
          />
        )}

        {/* 3. Pattern Layer */}
        {!PERFORMANCE_MODE && (
          <PrivacyPattern opacity={1} type={pattern} color={patternColor} />
        )}
      </AnimatedView>
    </View>
  );
};

export default PrivacyOverlay;
