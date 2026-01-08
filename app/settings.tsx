
import { View, StyleSheet, Text } from 'react-native';
import Slider from '@react-native-community/slider';
import { ThemedText } from '../components/themed-text';
import { ThemedView } from '../components/themed-view';
import { useState } from 'react';
import ViewShieldEngine from '../src/services/ViewShieldEngine';

export default function SettingsScreen() {
  const [sensitivity, setSensitivity] = useState(0.5);

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>Settings</ThemedText>

      <View style={styles.settingItem}>
        <ThemedText type="subtitle">Sensitivity</ThemedText>
        <ThemedText>Adjust the angle at which the privacy filter activates.</ThemedText>
        <Slider
          style={{ width: '100%', height: 40 }}
          minimumValue={0}
          maximumValue={1}
          value={sensitivity}
          onValueChange={(value: number) => {
            setSensitivity(value);
            ViewShieldEngine.setSensitivity(value);
          }}
          minimumTrackTintColor="#007AFF"
          maximumTrackTintColor="#000000"
        />
        <View style={styles.sliderLabels}>
            <Text>Less Sensitive</Text>
            <Text>More Sensitive</Text>
        </View>
      </View>

    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 60, // Add padding for status bar
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  settingItem: {
    marginBottom: 20,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%'
  }
});
