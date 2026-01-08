
import SensorManager from './SensorManager';
import PrivacyFilter from './PrivacyFilter';
import AppDetection from './AppDetection';
import { Gyroscope, Accelerometer } from 'expo-sensors';

const PROTECTED_APPS = ['com.bank.app'];

class ViewShieldEngine {
  private static instance: ViewShieldEngine;
  private sensitivity: number = 0.5;
  private acceleration: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

  private constructor() {}

  public static getInstance(): ViewShieldEngine {
    if (!ViewShieldEngine.instance) {
      ViewShieldEngine.instance = new ViewShieldEngine();
    }
    return ViewShieldEngine.instance;
  }

  public start() {
    SensorManager.start();
    AppDetection.start();

    AppDetection.on('appChange', (currentApp: string) => {
      if (PROTECTED_APPS.includes(currentApp)) {
        this.activatePrivacyFilter();
      } else {
        this.deactivatePrivacyFilter();
      }
    });
  }

  public stop() {
    SensorManager.stop();
    AppDetection.stop();
  }

  public setSensitivity(sensitivity: number) {
    this.sensitivity = sensitivity;
  }

  private activatePrivacyFilter() {
    Accelerometer.addListener(accelerometerData => {
      this.acceleration = accelerometerData;
    });

    Gyroscope.addListener(gyroscopeData => {
        const { x, y, z } = gyroscopeData;
        const angle = this.calculateAngle(this.acceleration.x, this.acceleration.y, this.acceleration.z);
        const privacyLevel = PrivacyFilter.calculatePrivacyLevel(angle, this.sensitivity);
        PrivacyFilter.applyPrivacyFilter(privacyLevel);
    });
  }

  private deactivatePrivacyFilter() {
    Gyroscope.removeAllListeners();
    Accelerometer.removeAllListeners();
  }

  private calculateAngle(ax: number, ay: number, az: number): number {
    const angle = Math.atan2(ay, Math.sqrt(ax * ax + az * az)) * (180 / Math.PI);
    return Math.abs(angle);
  }
}

export default ViewShieldEngine.getInstance();
