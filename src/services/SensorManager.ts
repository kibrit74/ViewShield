
import { Gyroscope, Accelerometer } from 'expo-sensors';
import { Subscription } from 'expo-modules-core';

const SENSOR_INTERVAL = 100; // 100ms

class SensorManager {
  private static instance: SensorManager;
  private gyroscopeSubscription: Subscription | null = null;
  private accelerometerSubscription: Subscription | null = null;

  private constructor() {}

  public static getInstance(): SensorManager {
    if (!SensorManager.instance) {
      SensorManager.instance = new SensorManager();
    }
    return SensorManager.instance;
  }

  public start() {
    Gyroscope.setUpdateInterval(SENSOR_INTERVAL);
    this.gyroscopeSubscription = Gyroscope.addListener(gyroscopeData => {
      // Process gyroscope data
    });

    Accelerometer.setUpdateInterval(SENSOR_INTERVAL);
    this.accelerometerSubscription = Accelerometer.addListener(accelerometerData => {
      // Process accelerometer data
    });
  }

  public stop() {
    this.gyroscopeSubscription?.remove();
    this.accelerometerSubscription?.remove();
  }
}

export default SensorManager.getInstance();
