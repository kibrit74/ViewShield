
import { Accelerometer, Gyroscope } from 'expo-sensors';
import AppDetection from './AppDetection';
import PrivacyFilter from './PrivacyFilter';
import SensorManager from './SensorManager';

const PROTECTED_APPS = ['com.bank.app'];

class ViewShieldEngine {
  private static instance: ViewShieldEngine;
  private sensitivity: number = 0.5;
  private acceleration: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

  private constructor() { }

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
      // Gyroscope measures rate of rotation, we mostly need Accelerometer for tilt "orientation".
      // But let's check if we have Accel data stored.
      // Actually, logic is better driven by Accelerometer updates for Tilt checking.
    });

    // State for Stability
    let lastGyro = { x: 0, y: 0, z: 0 };
    let stabilityCounter = 0;
    let isReadingMode = false;

    Gyroscope.addListener(gyroscopeData => {
      const { x, y, z } = gyroscopeData;
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      // Thresholds (in rad/s)
      const TABLE_THRESHOLD = 0.04;
      // Increased from 1.5 to 2.5 to handle Bus/Metro vibrations.
      // Public transport has high linear acceleration (bumps) but low rotation speed compared to walking/running.
      const MOTION_THRESHOLD = 2.5;

      // "Reading Mode" requires "Micro-tremor" (Natural hand instability)
      // It should be ABOVE Table threshold but BELOW Motion threshold.

      const isSteadyHand = magnitude > TABLE_THRESHOLD && magnitude < MOTION_THRESHOLD;

      if (isSteadyHand) {
        stabilityCounter = Math.min(stabilityCounter + 1, 15); // Increase max confidence (so it takes longer to drop)
      } else {
        // Decay slower (was -2, now -1) so a single bump on the bus doesn't black out the screen
        stabilityCounter = Math.max(stabilityCounter - 1, 0);
      }

      // If high confidence of steady hand, we are likely reading.
      isReadingMode = stabilityCounter > 4;
    });

    Accelerometer.addListener(accelerometerData => {
      this.acceleration = accelerometerData;
      const { x, y, z } = accelerometerData;

      // 1. Calculate base privacy from Angle
      let privacyState = PrivacyFilter.calculatePrivacyState(x, y, z, this.sensitivity);

      // 2. Override based on Stability (Reading Mode)
      // If NOT in Reading Mode (e.g. On Table or Walking), Force Privacy.
      if (!isReadingMode) {
        // Force full privacy implementation for "Public Transport"
        // If we lose stability (e.g. put in pocket or walking), block everything.
        privacyState = { left: 1, right: 1, top: 1, bottom: 1 };
      }

      PrivacyFilter.applyPrivacyFilter(privacyState);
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
