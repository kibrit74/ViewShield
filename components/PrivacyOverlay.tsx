
import React, { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import PrivacyFilter from '../src/services/PrivacyFilter';

const PrivacyOverlay: React.FC = () => {
  const [privacyLevel, setPrivacyLevel] = useState(1.0);

  useEffect(() => {
    const handlePrivacyChange = (level: number) => {
      setPrivacyLevel(level);
    };

    PrivacyFilter.on('privacyChange', handlePrivacyChange);

    return () => {
      PrivacyFilter.off('privacyChange', handlePrivacyChange);
    };
  }, []);

  if (privacyLevel >= 1.0) {
    return null;
  }

  return (
    <View
      style={[
        styles.overlay,
        { opacity: 1.0 - privacyLevel },
      ]}
      pointerEvents="none"
    />
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'black',
  },
});

export default PrivacyOverlay;
