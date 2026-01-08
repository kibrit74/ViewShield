
import { Gyroscope, Accelerometer } from 'expo-sensors';

const SENSOR_INTERVAL = 100; // 100ms

class SensorManager {
  private static instance: SensorManager;
  private gyroscopeSubscription: { remove: () => void } | null = null;
  private accelerometerSubscription: { remove: () => void } | null = null;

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
