
import { BlurView } from 'expo-blur';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import PrivacyFilter from '../src/services/PrivacyFilter';
import ViewShieldEngine from '../src/services/ViewShieldEngine';
import type { PatternType, ProtectionMode } from '../src/types';
import PrivacyPattern from './PrivacyPattern';

// Smooth interpolation helper
const lerp = (current: number, target: number, factor: number) => {
  return current + (target - current) * factor;
};

const PrivacyOverlay: React.FC = () => {
  const [privacyState, setPrivacyState] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  const [displayOpacity, setDisplayOpacity] = useState(0);
  const [pattern, setPattern] = useState<PatternType>('lines');
  const [panicActive, setPanicActive] = useState(false); // Local state for instant panic response
  // const [protectionMode, setProtectionMode] = useState<ProtectionMode>(ViewShieldEngine.getProtectionMode());
  // const [patternColor, setPatternColor] = useState<string>(ViewShieldEngine.getPatternColor());
  const [protectionMode, setProtectionMode] = useState<ProtectionMode>('full');
  const [patternColor, setPatternColor] = useState<string>('#000000');
  const targetOpacityRef = useRef(0);
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    // Initialize
    setPattern(ViewShieldEngine.getPattern());
    setProtectionMode(ViewShieldEngine.getProtectionMode());
    setPatternColor(ViewShieldEngine.getPatternColor());

    const handlePrivacyChange = (state: { left: number; right: number; top: number; bottom: number }) => {
      setPrivacyState(state);

      // Calculate max opacity for global smoothing logic
      // In Directional mode, we might want to track the MAX of any side
      const maxOpacity = Math.max(state.left, state.right, state.top, state.bottom);
      targetOpacityRef.current = maxOpacity;

      // Ensure minimal processing if inactive
      if (maxOpacity === 0) setDisplayOpacity(0);
    };

    const handlePatternChange = (newPattern: any) => {
      setPattern(newPattern);
    };

    const handleModeChange = (newMode: any) => {
      setProtectionMode(newMode);
    };






    const handleColorChange = (newColor: any) => {
      setPatternColor(newColor);
    };

    const handleShake = (data: { panicMode: boolean }) => {
      if (data.panicMode) {
        setPanicActive(true);
        // Reset local panic state after 5s (sync with Engine)
        setTimeout(() => setPanicActive(false), 5000);
      }
    };

    PrivacyFilter.on('privacyChange', handlePrivacyChange as any);
    ViewShieldEngine.on('patternChange', handlePatternChange as any);
    ViewShieldEngine.on('protectionModeChange', handleModeChange as any);
    ViewShieldEngine.on('patternColorChange', handleColorChange as any);
    ViewShieldEngine.on('shakeDetected', handleShake as any);

    const smoothingInterval = setInterval(() => {
      setDisplayOpacity(prev => {
        const target = targetOpacityRef.current;
        if (target === 0 && prev < 0.1) return 0;
        const speed = target > prev ? 0.3 : (target === 0 ? 0.25 : 0.15);
        const newValue = lerp(prev, target, speed);
        if (Math.abs(newValue - target) < 0.02) return target;
        return newValue;
      });
    }, 32);

    return () => {
      PrivacyFilter.off('privacyChange', handlePrivacyChange as any);
      ViewShieldEngine.off('patternChange', handlePatternChange as any);
      ViewShieldEngine.off('protectionModeChange', handleModeChange as any);
      ViewShieldEngine.off('patternColorChange', handleColorChange as any);
      ViewShieldEngine.off('shakeDetected', handleShake as any);
      clearInterval(smoothingInterval);
    };
  }, []);

  // PANIC OVERLAY - Absolute Blackout
  if (panicActive) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', zIndex: 9999 }]}>
        {/* Optional: Show a subtle "Protected" icon or just pure black */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <PrivacyPattern opacity={0.2} type='text' color='#333' />
        </View>
      </View>
    );
  }

  if (displayOpacity <= 0.08) return null;


  // Full mode: original behavior
  const intensity = displayOpacity * 100;
  // Performance optimization: Disable expensive Blur and Patterns if needed
  const PERFORMANCE_MODE = false;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={StyleSheet.absoluteFill} pointerEvents="none">

        {/* Base Dim - Always active */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0, ${displayOpacity * (PERFORMANCE_MODE ? 0.98 : 0.92)})` }]} />

        {/* Blur Layer (reduced intensity for performance) - Skip in Perf Mode */}
        {!PERFORMANCE_MODE && displayOpacity > 0.4 && (
          <BlurView intensity={intensity * 0.5} style={StyleSheet.absoluteFill} tint="dark" />
        )}
      </View>

      {/* Pattern Layer - Skip in Perf Mode */}
      {!PERFORMANCE_MODE && (
        <PrivacyPattern opacity={displayOpacity} type={pattern} color={patternColor} />
      )}

    </View>
  );
};

export default PrivacyOverlay;
