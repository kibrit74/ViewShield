
import { Accelerometer, Gyroscope } from 'expo-sensors';
import { SENSOR_CONFIG } from '../config';

/**
 * SensorManager - Centralized sensor lifecycle management
 */
class SensorManager {
  private static instance: SensorManager;
  private gyroscopeSubscription: { remove: () => void } | null = null;
  private accelerometerSubscription: { remove: () => void } | null = null;

  private constructor() { }

  public static getInstance(): SensorManager {
    if (!SensorManager.instance) {
      SensorManager.instance = new SensorManager();
    }
    return SensorManager.instance;
  }

  public start() {
    Gyroscope.setUpdateInterval(SENSOR_CONFIG.updateIntervalMs);
    this.gyroscopeSubscription = Gyroscope.addListener(() => { });

    Accelerometer.setUpdateInterval(SENSOR_CONFIG.updateIntervalMs);
    this.accelerometerSubscription = Accelerometer.addListener(() => { });
  }

  public stop() {
    this.gyroscopeSubscription?.remove();
    this.accelerometerSubscription?.remove();
  }
}

export default SensorManager.getInstance();
