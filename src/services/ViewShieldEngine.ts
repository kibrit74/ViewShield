
import { Accelerometer, Gyroscope } from 'expo-sensors';
import type { AppStateStatus } from 'react-native';
import { AppState, Vibration } from 'react-native';
import { ENGINE_CONFIG, SENSOR_CONFIG } from '../config';
import type { AccelerometerData, EngineEventType, PatternType } from '../types';
import AppDetection from './AppDetection';
import PrivacyFilter from './PrivacyFilter';
import SensorManager from './SensorManager';

// Event listener type
type EngineEventListener = (data: unknown) => void;

/**
 * ViewShieldEngine - Core privacy protection engine
 * Manages sensors, privacy state, and protection modes
 */
class ViewShieldEngine {
  private static instance: ViewShieldEngine;

  // Sensitivity and acceleration
  private sensitivity = 1.0;
  private acceleration: AccelerometerData = { x: 0, y: 0, z: 0 };
  private smoothedAccel: AccelerometerData = { x: 0, y: 0, z: -1 };

  // State flags
  private protectedApps: string[] = [];
  private isRunning = false;
  private panicMode = false;
  private lastShakeTime = 0;
  private pattern: PatternType = 'lines';

  // DND (Do Not Disturb) Mode
  private dndMode = false;
  private dndEndTime: number | null = null;

  // Reading mode state
  private stabilityCounter = 0;
  private isReadingMode = false;

  // Event emitter
  private eventListeners: Map<EngineEventType, EngineEventListener[]> = new Map();

  private constructor() { }

  public static getInstance(): ViewShieldEngine {
    if (!ViewShieldEngine.instance) {
      ViewShieldEngine.instance = new ViewShieldEngine();
    }
    return ViewShieldEngine.instance;
  }

  // Event emitter methods
  public on(event: EngineEventType, listener: EngineEventListener) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(listener);
  }

  public off(event: EngineEventType, listener: EngineEventListener) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      this.eventListeners.set(event, listeners.filter(l => l !== listener));
    }
  }

  private emit(event: EngineEventType, data: any) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(data));
    }
  }

  public setPattern(pattern: 'lines' | 'dots' | 'grid' | 'solid') {
    this.pattern = pattern;
    this.emit('patternChange', pattern);
  }

  public getPattern() {
    return this.pattern;
  }

  // DND Mode Methods
  public enableDND(durationMinutes: number | null = null) {
    this.dndMode = true;
    if (durationMinutes !== null) {
      this.dndEndTime = Date.now() + (durationMinutes * 60 * 1000);
    } else {
      this.dndEndTime = null; // Indefinite
    }
    // Clear privacy when DND is enabled
    PrivacyFilter.applyPrivacyFilter({ left: 0, right: 0, top: 0, bottom: 0 });
    this.emit('dndChange', { enabled: true, endTime: this.dndEndTime });
  }

  public disableDND() {
    this.dndMode = false;
    this.dndEndTime = null;
    this.emit('dndChange', { enabled: false, endTime: null });
  }

  public getDNDStatus() {
    // Check if DND should auto-expire
    if (this.dndMode && this.dndEndTime !== null && Date.now() > this.dndEndTime) {
      this.disableDND();
    }
    return {
      enabled: this.dndMode,
      endTime: this.dndEndTime,
      remainingMs: this.dndEndTime ? Math.max(0, this.dndEndTime - Date.now()) : null
    };
  }

  // AppState subscription for battery optimization
  private appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

  public start() {
    if (this.isRunning) return;
    this.isRunning = true;
    SensorManager.start();
    this.activatePrivacyFilter();

    // Battery optimization: pause sensors when app is in background
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Pause sensors when app is not active
        this.deactivatePrivacyFilter();
        SensorManager.stop();
      } else if (nextAppState === 'active' && this.isRunning) {
        // Resume sensors when app becomes active
        SensorManager.start();
        this.activatePrivacyFilter();
      }
    });
  }

  public stop() {
    this.isRunning = false;
    this.panicMode = false;

    // Remove AppState listener for battery optimization
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    // Stop sensor services
    SensorManager.stop();
    AppDetection.stop();

    // Clear ALL sensor listeners
    Accelerometer.removeAllListeners();
    Gyroscope.removeAllListeners();

    // Force privacy to OFF
    const offState = { left: 0, right: 0, top: 0, bottom: 0 };
    PrivacyFilter.applyPrivacyFilter(offState);

    // Emit to UI
    this.emit('angleUpdate', { angle: 0, isProtected: false });
  }

  public setSensitivity(sensitivity: number) {
    this.sensitivity = sensitivity;
  }

  public setProtectedApps(apps: string[]) {
    this.protectedApps = apps;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  // PANIC MODE - Shake to Max
  public triggerPanic() {
    this.panicMode = true;
    Vibration.vibrate(200); // Short vibration feedback
    PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
    this.emit('shakeDetected', { panicMode: true });

    // Auto-reset panic after 5 seconds
    setTimeout(() => {
      this.panicMode = false;
    }, 5000);
  }

  private detectShake(x: number, y: number, z: number): boolean {
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();

    // Shake threshold: ~2.5G and at least 500ms since last shake
    if (magnitude > 2.5 && (now - this.lastShakeTime) > 500) {
      this.lastShakeTime = now;
      return true;
    }
    return false;
  }

  private calculateTiltAngle(x: number, y: number, z: number): number {
    // Calculate angle from vertical (0° = upright, 90° = horizontal)
    const angle = Math.atan2(Math.abs(x), Math.sqrt(y * y + z * z)) * (180 / Math.PI);
    return Math.round(angle);
  }

  private activatePrivacyFilter() {
    // Gyroscope listener for reading mode detection
    Gyroscope.addListener(gyroscopeData => {
      const { x, y, z } = gyroscopeData;
      const magnitude = Math.sqrt(x * x + y * y + z * z);

      // "Reading Mode" = hand micro-tremor (above table, below motion)
      const isSteadyHand = magnitude > ENGINE_CONFIG.tableGyroThreshold &&
        magnitude < ENGINE_CONFIG.motionGyroThreshold;

      if (isSteadyHand) {
        this.stabilityCounter = Math.min(this.stabilityCounter + 1, SENSOR_CONFIG.stabilityMaxCounter);
      } else {
        this.stabilityCounter = Math.max(this.stabilityCounter - SENSOR_CONFIG.stabilityDecayRate, 0);
      }

      // If high confidence of steady hand, we are likely reading
      this.isReadingMode = this.stabilityCounter > ENGINE_CONFIG.readingModeStabilityThreshold;
    });

    Accelerometer.addListener(accelerometerData => {
      this.acceleration = accelerometerData;
      const { x, y, z } = accelerometerData;

      // 0. CHECK DND MODE - Skip all processing if DND is active
      const dndStatus = this.getDNDStatus();
      if (dndStatus.enabled) {
        this.emit('angleUpdate', { angle: 0, isProtected: false });
        return; // DND active, no privacy processing
      }

      // 1. APPLY EMA SMOOTHING - Reduces flicker while walking
      this.smoothedAccel.x += ENGINE_CONFIG.smoothFactor * (x - this.smoothedAccel.x);
      this.smoothedAccel.y += ENGINE_CONFIG.smoothFactor * (y - this.smoothedAccel.y);
      this.smoothedAccel.z += ENGINE_CONFIG.smoothFactor * (z - this.smoothedAccel.z);

      const sx = this.smoothedAccel.x;
      const sy = this.smoothedAccel.y;
      const sz = this.smoothedAccel.z;

      // 2. SHAKE DETECTION - Panic Mode trigger (use raw values for shake)
      if (this.detectShake(x, y, z)) {
        this.triggerPanic();
        return; // Skip normal processing during shake
      }

      // 3. PANIC MODE - Override everything with full privacy
      if (this.panicMode) {
        PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
        return;
      }

      // 4. Calculate privacy based on SMOOTHED angle
      let privacyState = PrivacyFilter.calculatePrivacyState(sx, sy, sz, this.sensitivity);

      // 4.5 READING MODE - Reduce protection by 30% if user is actively reading
      if (this.isReadingMode) {
        const reduction = 0.7; // 30% reduction
        privacyState = {
          left: privacyState.left * reduction,
          right: privacyState.right * reduction,
          top: privacyState.top * reduction,
          bottom: privacyState.bottom * reduction,
        };
      }

      // 5. Calculate and emit current angle for UI (use smoothed)
      const angle = this.calculateTiltAngle(sx, sy, sz);
      const isProtected = Math.max(privacyState.left, privacyState.right, privacyState.top, privacyState.bottom) > 0.1;
      this.emit('angleUpdate', { angle, isProtected });

      PrivacyFilter.applyPrivacyFilter(privacyState);
    });
  }

  private deactivatePrivacyFilter() {
    Gyroscope.removeAllListeners();
    Accelerometer.removeAllListeners();
  }
}

export default ViewShieldEngine.getInstance();
