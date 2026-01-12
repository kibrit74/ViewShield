
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import * as ScreenCapture from 'expo-screen-capture';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as TaskManager from 'expo-task-manager';
import { AppState, NativeModules, Platform, Vibration } from 'react-native';
import { DEFAULT_SCHEDULES, ENGINE_CONFIG, PRESETS, PRIVACY_CONFIG, SENSOR_CONFIG } from '../config';
import type { AccelerometerData, CamouflageType, EngineEventListener, EngineEventType, PatternType, ProtectionMode, ProtectionStrategy, ScheduleItem, ShakeAction } from '../types';
import AppDetection from './AppDetection';
import PrivacyFilter from './PrivacyFilter';
import SensorManager from './SensorManager';
import SmartSensorAI from './SmartSensorAI';

const { OverlayModule } = NativeModules;

const HEARTBEAT_TASK = 'BACKGROUND_HEARTBEAT_TASK';

// Define the background task (must be global)
TaskManager.defineTask(HEARTBEAT_TASK, async ({ data, error }: any) => {
  if (error) {
    console.log('[ViewShield] Heartbeat task error:', error);
    return;
  }
  if (data) {
    // const { locations } = data; // We don't actually care about the location data
    console.log('[ViewShield] Heartbeat Pulse');
  }
});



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
  private protectionMode: ProtectionMode = PRIVACY_CONFIG.defaultProtectionMode;
  private patternColor: string = '#000000';

  // DND (Do Not Disturb) Mode
  private dndMode = false;
  private dndEndTime: number | null = null;

  // Reading mode state
  private stabilityCounter = 0;
  private isReadingMode = false;

  // Schedules
  private schedules: ScheduleItem[] = DEFAULT_SCHEDULES;
  private scheduleCheckInterval: NodeJS.Timeout | null = null;
  private activeScheduleId: string | null = null;

  // Public permission wrappers
  public hasUsagePermission(): boolean {
    return AppDetection.hasPermission();
  }

  public requestUsagePermission() {
    AppDetection.requestPermission();
  }

  // Auto-Pause State
  private isLandscape = false;
  private landscapeDebounceTime = 0;

  // WiFi Safe Mode
  private wifiSafeMode = false;

  // Wifi Safe Mode state
  private isWifiSafe = false;

  // Screen Capture (managed by Platform API wrapper in methods)
  // private screenCaptureEnabled = ...

  // Camouflage Mode
  private shakeAction: ShakeAction = 'max_privacy'; // Default action for shake
  private camouflageType: CamouflageType = 'black';
  private isCamouflaged = false;

  private protectionStrategy: ProtectionStrategy = 'hybrid';

  // Face Detection State
  private hasFace = true; // Default to true to assume user is there if tracking off
  private faceTrackingEnabled = true; // Default on, controlled by strategy

  // Event emitter
  private eventListeners: Map<EngineEventType, EngineEventListener[]> = new Map();

  // Overlay Throttling
  private lastOverlayUpdate = 0;
  // Overlay Throttling
  private lastOverlayUpdate = 0;
  private constantUpdateInterval: NodeJS.Timeout | null = null;
  private debugInterval: NodeJS.Timeout | null = null;
  private isDebugMode = false;
  private currentDetectedPackage = "Unknown";



  private constructor() {
    this.loadState();
  }

  private async loadState() {

    // if (Platform.OS === 'web') return; // Removed to ensure state loads in Expo Go
    try {
      const keys = [
        'viewShield_sensitivity',
        'viewShield_pattern',
        'viewShield_protectionMode',
        'viewShield_patternColor',
        'viewShield_wifiSafeMode',
        'viewShield_shakeAction',
        'viewShield_camouflageType',
        'viewShield_schedules',
        'viewShield_protectionStrategy'
      ];
      const result = await AsyncStorage.multiGet(keys);
      const data: any = {};
      result.forEach(([key, value]) => { if (value) data[key] = value; });

      if (data['viewShield_sensitivity']) this.sensitivity = parseFloat(data['viewShield_sensitivity']);
      if (data['viewShield_pattern']) this.pattern = data['viewShield_pattern'] as any;
      if (data['viewShield_protectionMode']) this.protectionMode = data['viewShield_protectionMode'] as any;
      if (data['viewShield_patternColor']) this.patternColor = data['viewShield_patternColor'];
      if (data['viewShield_wifiSafeMode']) this.wifiSafeMode = data['viewShield_wifiSafeMode'] === 'true';
      if (data['viewShield_shakeAction']) this.shakeAction = data['viewShield_shakeAction'] as any;
      if (data['viewShield_camouflageType']) this.camouflageType = data['viewShield_camouflageType'] as any;
      if (data['viewShield_schedules']) this.schedules = JSON.parse(data['viewShield_schedules']);
      if (data['viewShield_protectionStrategy']) {
        this.protectionStrategy = data['viewShield_protectionStrategy'] as any;
        this.applyStrategy();
      }

      // Signal UI to update if needed (optional, but good for sync)
      // this.emit('stateLoaded', this); 
    } catch (e) {
      console.warn('Failed to load ViewShield state:', e);
    }
  }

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

  public setHasFace(hasFace: boolean) {
    this.hasFace = hasFace;
    // Force immediate check if face state changes
    // this.checkPrivacy(); 
  }

  public setPattern(pattern: PatternType) {
    this.pattern = pattern;
    this.emit('patternChange', pattern);
    AsyncStorage.setItem('viewShield_pattern', pattern);
  }

  public getPattern() {
    return this.pattern;
  }

  public setProtectionMode(mode: ProtectionMode) {
    this.protectionMode = mode;
    this.emit('protectionModeChange', mode);
    AsyncStorage.setItem('viewShield_protectionMode', mode);
  }

  public getProtectionMode(): ProtectionMode {
    return this.protectionMode;
  }

  public setProtectionStrategy(strategy: ProtectionStrategy) {
    this.protectionStrategy = strategy;
    this.applyStrategy();
    AsyncStorage.setItem('viewShield_protectionStrategy', strategy);
    this.emit('protectionStrategyChange', strategy); // Ensure this event type exists or use generic update
  }

  public getProtectionStrategy(): ProtectionStrategy {
    return this.protectionStrategy;
  }

  private applyStrategy() {
    // Configure internal flags based on strategy
    switch (this.protectionStrategy) {
      case 'hybrid':
        this.faceTrackingEnabled = true;
        break;
      case 'face_only':
        this.faceTrackingEnabled = true;
        break;
      case 'gyro_only':
        this.faceTrackingEnabled = false;
        this.hasFace = true; // Assume face present so existing logic doesn't block
        break;
    }
    console.log(`[ViewShieldEngine] Strategy Applied: ${this.protectionStrategy}, FaceTracking: ${this.faceTrackingEnabled}`);
  }

  public setPatternColor(color: string) {
    this.patternColor = color;
    this.emit('patternColorChange', color);
    AsyncStorage.setItem('viewShield_patternColor', color);
  }

  public getPatternColor(): string {
    return this.patternColor;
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

  // Schedule Methods
  public getSchedules(): ScheduleItem[] {
    return this.schedules;
  }

  public setSchedules(schedules: ScheduleItem[]) {
    this.schedules = schedules;
    this.checkSchedules(); // Check immediately
  }

  private startScheduleChecker() {
    this.checkSchedules();
    if (this.scheduleCheckInterval) clearInterval(this.scheduleCheckInterval);
    this.scheduleCheckInterval = setInterval(() => {
      this.checkSchedules();
      // Also check WiFi if enabled (Smart Mode)
      if (this.wifiSafeMode) this.checkWifiStatus();
    }, 5000) as any; // Check every 5 seconds (Combined loop for efficiency)
  }

  private checkSchedules() {
    const now = new Date();
    const currentDay = now.getDay(); // 0-6
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    // Find active schedule
    const activeSchedule = this.schedules.find(s =>
      s.enabled &&
      s.days.includes(currentDay) &&
      currentTime >= s.startTime &&
      currentTime < s.endTime
    );

    if (activeSchedule) {
      if (this.activeScheduleId !== activeSchedule.id) {
        // New schedule active
        this.activeScheduleId = activeSchedule.id;
        const preset = PRESETS[activeSchedule.preset];
        if (preset) {
          this.setSensitivity(preset.sensitivity);
          this.emit('scheduleActivated', activeSchedule);
        }
      }
    } else {
      if (this.activeScheduleId) {
        // Schedule ended
        this.activeScheduleId = null;
        // Optionally revert to default? Leaving as is for now to avoid unexpected behavior.
      }
    }
  }

  public setWifiSafeMode(enabled: boolean) {
    this.wifiSafeMode = enabled;
    if (enabled) this.checkWifiStatus();
    AsyncStorage.setItem('viewShield_wifiSafeMode', enabled ? 'true' : 'false');
  }

  public getWifiSafeMode(): boolean {
    return this.wifiSafeMode;
  }

  // Screen Capture Protection
  public async setScreenCaptureProtection(enabled: boolean) {
    if (Platform.OS === 'web') return;
    if (enabled) {
      await ScreenCapture.preventScreenCaptureAsync();
    } else {
      await ScreenCapture.allowScreenCaptureAsync();
    }
  }

  public isScreenCaptureProtected(): boolean {
    return true; // expo-screen-capture doesn't provide a getter, we assume it works if we set it.
  }

  // Camouflage Mode Logic
  public setShakeAction(action: ShakeAction) {
    this.shakeAction = action;
    AsyncStorage.setItem('viewShield_shakeAction', action);
  }

  public getShakeAction(): ShakeAction {
    return this.shakeAction;
  }

  public setCamouflageType(type: CamouflageType) {
    this.camouflageType = type;
    this.emit('camouflageTypeChange', type);
    AsyncStorage.setItem('viewShield_camouflageType', type);
  }

  public getCamouflageType(): CamouflageType {
    return this.camouflageType;
  }

  public isCamouflageActive(): boolean {
    return this.isCamouflaged;
  }

  public setCamouflageActive(active: boolean) {
    this.isCamouflaged = active;
    this.emit('camouflageActiveChange', active);
  }

  public setFaceDetected(hasFace: boolean) {
    this.hasFace = hasFace;
    // Immediate feedback if no face
    if (!hasFace && this.faceTrackingEnabled) {
      PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
    }
  }

  public setFaceTrackingEnabled(enabled: boolean) {
    this.faceTrackingEnabled = enabled;
  }

  private async checkWifiStatus() {
    if (!this.wifiSafeMode) return;
    try {
      const state = await Network.getNetworkStateAsync();
      if (state.type === Network.NetworkStateType.WIFI && state.isConnected) {
        // Connected to WiFi - Safe Zone
        // Decrease sensitivity to 0 (effectively disabling protection) or pause engine
        // Only if not in explicit toggle 'full' mode (optional choice, but user wants 'Rest Zone')

        console.log('[ViewShield] Wifi Safe Zone Active - Disabling Protection');
        this.isWifiSafe = true;
        this.emit('angleUpdate', { angle: 0, isProtected: false });
        return;
      } else {
        this.isWifiSafe = false;
      }
    } catch (e) {
      // Ignore network errors
    }
  }

  // AppState subscription for battery optimization
  private appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

  public start() {
    if (this.isRunning) {
      console.log('[ViewShieldEngine] Already running, skipping start.');
      return;
    }
    console.log('[ViewShieldEngine] STARTING ENGINE...');
    this.isRunning = true;
    SensorManager.start();
    SmartSensorAI.startAI(); // Phase 1: Initialize GPS/FFT
    this.activatePrivacyFilter();

    // Battery optimization: REMOVED for System Overlay support.
    // We now keep sensors ACTIVE even in background to drive the overlay.
    // The Service in Android will handle its own lifecycle if needed, 
    // but here we just need to keep generating data.

    // Check permission just in case
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.checkPermission().then((hasPermission: boolean) => {
        if (!hasPermission) {
          console.log('[ViewShieldEngine] Overlay Permission NOT granted. Requesting...');
          OverlayModule.requestPermission();
        }
      }).catch((e: any) => console.warn('[ViewShieldEngine] Overlay check failed', e));
    }

    // Listen to App Detection
    AppDetection.on('appChange', (packageName: string) => {
      const isProtected = AppDetection.isProtected(packageName);
      this.currentDetectedPackage = packageName;
      console.log(`[ViewShieldEngine] App Changed: ${packageName}, Protected: ${isProtected}`);

      if (!isProtected) {
        // Force disable protection for this app
        this.setProtectionMode('none' as any); // Or custom logic to mute sensors
        // Better: We just set a flag to ignore sensors, similar to DND
        this.enableDND(); // Reusing DND logic as "App Allowed" mode?
        // Actually, let's just use DND indefinitely while in this app.
      } else {
        // App IS protected. If we were in DND (because of non-protected app), disable DND?
        // We need to be careful not to override MANUAL DND.
        // For now, let's just disable DND if it wasn't manually set? 
        // Simplifying: If isProtected, we ensure DND is OFF (unless user manually set it? Too complex for now).
        this.disableDND();
        this.disableDND();
      }
    });

    this.startHeartbeat();

    // Start Debug Loop if needed
    if (this.isDebugMode) {
      this.startDebugLoop();
    }
  }

  public setDebugMode(enabled: boolean) {
    this.isDebugMode = enabled;
    if (enabled) {
      this.startDebugLoop();
    } else {
      if (this.debugInterval) clearInterval(this.debugInterval);
      // Clear debug overlay
      if (OverlayModule && Platform.OS === 'android') {
        OverlayModule.updateDebug(false, "");
      }
    }
  }

  private startDebugLoop() {
    if (this.debugInterval) clearInterval(this.debugInterval);
    this.debugInterval = setInterval(async () => {
      if (!this.isDebugMode) return;

      const hasOverlayPerm = await OverlayModule.checkPermission();
      const hasUsagePerm = AppDetection.hasPermission();
      const isProtected = AppDetection.isProtected(this.currentDetectedPackage);

      const debugText = `DEBUG MODE ACTIVE\n` +
        `Pkg: ${this.currentDetectedPackage}\n` +
        `Protected: ${isProtected}\n` +
        `Overlay Perm: ${hasOverlayPerm ? 'YES' : 'NO'}\n` +
        `Usage Perm: ${hasUsagePerm ? 'YES' : 'NO'}\n` +
        `Angle: ${this.lastShakeTime} (timestamp)\n` + // Placeholder, real angle is local
        `Mode: ${this.protectionMode}`;

      if (OverlayModule && Platform.OS === 'android') {
        OverlayModule.updateDebug(true, debugText);
      }
    }, 1000);
  }

  private async startHeartbeat() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('[ViewShield] Foreground location permission denied');
        return;
      }

      const bgStatus = await Location.requestBackgroundPermissionsAsync();
      if (bgStatus.status === 'granted') {
        console.log('[ViewShield] Starting Background Heartbeat...');
        await Location.startLocationUpdatesAsync(HEARTBEAT_TASK, {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10, // Update every 10 meters
          deferredUpdatesInterval: 5000, // Minimum 5 seconds between updates
          foregroundService: {
            notificationTitle: "ViewShield Active",
            notificationBody: "Privacy protection is active in background.",
            notificationColor: "#007AFF",
          }
        });
      } else {
        console.log('[ViewShield] Background location permission denied');
      }
    } catch (e) {
      console.warn('[ViewShield] Failed to start heartbeat:', e);
    }
  }

  public stop() {
    this.isRunning = false;
    this.panicMode = false;

    // Remove AppState listener for battery optimization
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    // Hide Overlay
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.hideOverlay();
    }

    // Stop sensor services
    SensorManager.stop();
    AppDetection.stop();
    SmartSensorAI.stopAI();

    // Clear ALL sensor listeners
    Accelerometer.removeAllListeners();
    Gyroscope.removeAllListeners();

    // Force privacy to OFF
    const offState = { left: 0, right: 0, top: 0, bottom: 0 };
    PrivacyFilter.applyPrivacyFilter(offState);

    // Emit to UI
    this.emit('angleUpdate', { angle: 0, isProtected: false });

    // Stop Heartbeat
    Location.stopLocationUpdatesAsync(HEARTBEAT_TASK).catch(e => console.log('Error stopping heartbeat', e));
  }

  public setSensitivity(sensitivity: number) {
    this.sensitivity = sensitivity;
    AsyncStorage.setItem('viewShield_sensitivity', sensitivity.toString());
  }

  public setProtectedApps(apps: string[]) {
    this.protectedApps = apps;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  // PANIC MODE - Shake to Max
  public triggerPanic() {
    const now = Date.now();
    if (now - this.lastShakeTime > 2000) { // Debounce shakes
      this.lastShakeTime = now;
      Vibration.vibrate([0, 200]); // Vibrate to confirm

      // Check configured action
      if (this.shakeAction === 'camouflage') {
        // Toggle camouflage on shake
        this.setCamouflageActive(true);
        // We won't set panicMode (max privacy) if we are camouflaging.
        // The privacy filter logic will be handled by the camouflage mode itself.
      } else {
        // Standard Max Privacy Mode
        this.panicMode = true;
        PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
        this.emit('shakeDetected', { panicMode: true });

        // Reset after 5 seconds
        setTimeout(() => {
          this.panicMode = false;
        }, 5000);
      }
    }
  }

  private detectShake(x: number, y: number, z: number): boolean {
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    const now = Date.now();

    // Shake threshold: 2.5G for Panic Mode (Vigorous shake)
    // Debounce: 500ms
    if (magnitude > 1.8 && (now - this.lastShakeTime) > 500) {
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
      try {
        this.acceleration = accelerometerData;
        const { x, y, z } = accelerometerData;

        // DEBUG LOG (Throttled)
        // if (Math.random() < 0.05) console.log(`[ViewShieldEngine] Accel Data: x=${x.toFixed(2)} y=${y.toFixed(2)} z=${z.toFixed(2)}`);

        // 0. CHECK FACE TRACKING (High Priority)
        if (this.faceTrackingEnabled && !this.hasFace) {
          // if (Math.random() < 0.05) console.log(`[ViewShieldEngine] Blocked by Face Tracking: Enabled=${this.faceTrackingEnabled}, HasFace=${this.hasFace}`);
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          this.emit('angleUpdate', { angle: 0, isProtected: true, reason: 'NO_FACE' });
          return;
        }

        // 0. CHECK DND / WIFI SAFE MODE
        let wifiProtectionScaler = 1; // Default to full protection
        if (this.isWifiSafe) {
          // ... logic
          wifiProtectionScaler = 0.25;
          if (Math.random() < 0.1) console.log('[ViewShieldEngine] Reduced by Wifi Safe Mode');
        }

        const dndStatus = this.getDNDStatus();
        if (dndStatus.enabled) {
          if (Math.random() < 0.1) console.log(`[ViewShieldEngine] BLOCKED by DND Mode. EndTime: ${dndStatus.endTime}`);
          this.emit('angleUpdate', { angle: 0, isProtected: false });
          // We only return if DND is confirmed explicit blocker, but let's allow landscape check below first? 
          // No, in previous code we return here.
          return;
        }
        // Even if DND is enabled, we need to check if we should DISABLE it (if it was enabled by landscape)
        // If we don't return here, the code below will run.
        // We only want to run logic if DND is OFF OR if we need to check landscape exit.

        // REMOVED INVERTED LOGIC
        // previously: if (!this.dndMode) return; 

        // Correct flow: If DND is enabled manually, we usually just return. 
        // But if enabled by Landscape, we need to keep checking accelerometer to see if we are back in Portrait.
        // For simplicity in this fix, we will just allow the loop to run the Landscape check, 
        // but suppress PrivacyFilter application if DND is on.

        // If DND is enabled manually, we usually just return. 
        // But if enabled by Landscape, we need to keep checking accelerometer to see if we are back in Portrait.
        // For simplicity in this fix, we will just allow the loop to run the Landscape check, 
        // but suppress PrivacyFilter application if DND is on.
        // but suppress PrivacyFilter application if DND is on.

        // 1. APPLY EMA SMOOTHING - Reduces flicker while walking
        this.smoothedAccel.x += ENGINE_CONFIG.smoothFactor * (x - this.smoothedAccel.x);
        this.smoothedAccel.y += ENGINE_CONFIG.smoothFactor * (y - this.smoothedAccel.y);
        this.smoothedAccel.z += ENGINE_CONFIG.smoothFactor * (z - this.smoothedAccel.z);

        const sx = this.smoothedAccel.x;
        const sy = this.smoothedAccel.y;
        const sz = this.smoothedAccel.z;

        // Calculate angle early for use in all conditions
        const angle = this.calculateTiltAngle(sx, sy, sz);

        // 2. SHAKE DETECTION - Panic Mode trigger (use raw values for shake)
        if (this.detectShake(x, y, z)) {
          this.triggerPanic();
          return; // Skip normal processing during shake
        }

        // 2.5 LANDSCAPE DETECTION (Auto-Pause for Video/Game)
        const isLandscapeNow = Math.abs(sx) > 0.75;
        const now = Date.now();

        if (isLandscapeNow !== this.isLandscape) {
          if (now - this.landscapeDebounceTime > 1000) { // 1 sec stability required
            this.isLandscape = isLandscapeNow;
            this.landscapeDebounceTime = now;

            if (this.isLandscape) {
              this.enableDND(); // Turn OFF privacy in landscape
            } else {
              this.disableDND(); // Turn ON privacy in portrait
            }
          }
        } else {
          this.landscapeDebounceTime = now;
        }

        // If DND is enabled (manually or by landscape), STOP here before applying privacy
        if (this.dndMode) {
          this.emit('angleUpdate', { angle: 0, isProtected: false });
          return;
        }

        // 3. PANIC MODE - Override everything with full privacy
        if (this.panicMode) {
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          // Emit shake detected again just in case UI missed it (Redundant but safe for "Pitch Black" request)
          this.emit('shakeDetected', { panicMode: true });
          return;
        }

        // --- AI CONTEXT AWARENESS & GRIP ANALYSIS ---
        // Feed data to SmartSensorAI
        const aiContext = SmartSensorAI.addSample(accelerometerData);
        const baselineOffset = SmartSensorAI.getBaselineOffset();
        const suggestedDensity = SmartSensorAI.getSuggestedDensity();

        // Adjust PROCESSED acceleration (smoothed) with baseline offset
        // This neutralizes the user's natural holding tilt
        const correctedSx = sx - baselineOffset.x;
        const correctedSy = sy - baselineOffset.y;

        // 4. Calculate privacy based on CORRECTED angles
        let privacyState = PrivacyFilter.calculatePrivacyState(correctedSx, correctedSy, sz, this.sensitivity);

        // Override for Wifi Safe Mode logic injection point if needed, 
        // but better handled by `checkWifiStatus` emitting 0 protection.

        // Apply Auto-Density (Scale opacity based on movement variance)
        // ENABLED: AI stability features active
        privacyState.left *= suggestedDensity;
        privacyState.right *= suggestedDensity;
        privacyState.top *= suggestedDensity;
        privacyState.bottom *= suggestedDensity;

        // Additional Heuristic adjustments based on AI Context
        if (aiContext === 'SNATCH') {
          // --- SNATCH GUARD ---
          // Immediate Panic Trigger
          this.triggerPanic();
        }
        else if (aiContext === 'POCKET') {
          // --- POCKET MODE ---
          // Full privacy (Blackout) to prevent accidental touches/battery drain
          // Just like panic, but auto-recovers when removed from pocket
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          this.emit('angleUpdate', { angle, isProtected: true, aiContext });
          return; // Skip normal privacy calc
        }
        else if (aiContext === 'TABLE') {
          // --- TABLE MODE (Strict) ---
          // AI now guarantees |Z| > 0.98. Safe to zero out.
          privacyState = { left: 0, right: 0, top: 0, bottom: 0 };
        }
        else if (aiContext === 'BED') {
          // --- BED MODE ---
          // User is likely lying on side.
          // The "Top/Bottom" curtains should practically be "Left/Right" relative to face.
          // For now, allow standard protection but maybe reduce density slightly for comfort.
          privacyState.left *= 0.8;
          privacyState.right *= 0.8;
        }
        else if (aiContext === 'WALKING') {
          const WALKING_CLAMP = 0.5;
          privacyState.left = Math.min(privacyState.left, WALKING_CLAMP);
          privacyState.right = Math.min(privacyState.right, WALKING_CLAMP);
        }
        // ----------------------------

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
        // const angle = this.calculateTiltAngle(sx, sy, sz); // Moved up
        const isProtected = Math.max(privacyState.left, privacyState.right, privacyState.top, privacyState.bottom) > 0.1;
        // Emit AI context too for debugging/UI
        this.emit('angleUpdate', { angle, isProtected, aiContext });

        // STRATEGY CHECK: If 'face_only', we do NOT apply angular privacy unless it was triggered by face detection earlier.
        // Face detection logic earlier already returns if no face.
        // So if we are here, it means we HAVE a face (or tracking disabled).
        // If 'face_only', we should force privacyState to 0 because we only care about face.
        if (this.protectionStrategy === 'face_only') {
          // Reset to 0 unless overriden by other high-priority modes (like panic/pocket which return earlier)
          PrivacyFilter.applyPrivacyFilter({ left: 0, right: 0, top: 0, bottom: 0 });
          return;
        }

        PrivacyFilter.applyPrivacyFilter(privacyState);

        // Wifi Safe Mode Scaling (Post-calculation)
        if (this.isWifiSafe) {
          privacyState.left *= 0.25;
          privacyState.right *= 0.25;
          privacyState.top *= 0.25;
          privacyState.bottom *= 0.25;
          // Re-apply with scaling
          PrivacyFilter.applyPrivacyFilter(privacyState);
        }

        // --- UPDATE SYSTEM OVERLAY (Throttled) ---
        const overlayTime = Date.now();
        if (overlayTime - this.lastOverlayUpdate > 100 && OverlayModule && Platform.OS === 'android') {
          this.lastOverlayUpdate = overlayTime;
          // Native Overlay expects a single opacity float for now, or we can update it to support directional if we expand the native module.
          // For now, let's use the MAX opacity of any side to ensure protection.
          // Pattern logic: If we have separate sides, our simple native overlay might just be a full screen tint.
          // Let's stick to max ch for now.
          const maxOpacity = Math.max(privacyState.left, privacyState.right, privacyState.top, privacyState.bottom);

          // Only update if opacity > 0 to save resources, or if we need to clear it (0)
          OverlayModule.updateOverlay(
            maxOpacity,
            this.pattern || 'black',
            this.patternColor || '#000000'
          );
        }
      } catch (err) {
        console.error('[ViewShieldEngine] CRITICAL SENSOR ERROR:', err);
      }
    });
  }

  private deactivatePrivacyFilter() {
    Gyroscope.removeAllListeners();
    Accelerometer.removeAllListeners();
  }
}

export default ViewShieldEngine.getInstance();
