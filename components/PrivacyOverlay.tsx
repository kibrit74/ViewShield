import { BlurView } from 'expo-blur';
import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import PrivacyFilter from '../src/services/PrivacyFilter';
import PrivacyPattern from './PrivacyPattern';

const PrivacyOverlay: React.FC = () => {
  const [privacyState, setPrivacyState] = useState({ left: 0, right: 0, top: 0, bottom: 0 });
  const { width, height } = useWindowDimensions();

  useEffect(() => {
    const handlePrivacyChange = (state: { left: number; right: number; top: number; bottom: number }) => {
      setPrivacyState(state);
    };

    PrivacyFilter.on('privacyChange', handlePrivacyChange);

    return () => {
      PrivacyFilter.off('privacyChange', handlePrivacyChange);
    };
  }, []);

  const maxOpacity = Math.max(
    privacyState.left,
    privacyState.right,
    privacyState.top,
    privacyState.bottom
  );

  if (maxOpacity <= 0.05) return null;

  const intensity = maxOpacity * 100;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* 1. Full Screen Blur */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <BlurView intensity={intensity} style={StyleSheet.absoluteFill} tint="dark" />
      </View>

      {/* 2. Full Screen Pattern */}
      <PrivacyPattern opacity={maxOpacity * 0.9} />

      {/* 3. Full Screen Vignette */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: `rgba(0,0,0, ${maxOpacity * 0.85})` }
        ]}
        pointerEvents="none"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
    overflow: 'hidden',
  },
});

export default PrivacyOverlay;
