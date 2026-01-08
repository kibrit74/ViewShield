
import SensorManager from './SensorManager';
import PrivacyFilter from './PrivacyFilter';
import AppDetection from './AppDetection';
import { Gyroscope } from 'expo-sensors';

const PROTECTED_APPS = ['com.bank.app'];

class ViewShieldEngine {
  private static instance: ViewShieldEngine;
  private sensitivity: number = 0.5;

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
    Gyroscope.addListener(gyroscopeData => {
        const { x, y, z } = gyroscopeData;
        const angle = this.calculateAngle(x,y,z)
        const privacyLevel = PrivacyFilter.calculatePrivacyLevel(angle, this.sensitivity)
        PrivacyFilter.applyPrivacyFilter(privacyLevel)
    });
  }

  private deactivatePrivacyFilter() {
    Gyroscope.removeAllListeners()
  }

  private calculateAngle(x: number, y: number, z: number): number {
    // This is a simplified calculation. A real implementation would use a more robust sensor fusion algorithm.
    return Math.abs(y * 100); 
  }
}

export default ViewShieldEngine.getInstance();
