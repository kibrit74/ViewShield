
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import * as ScreenCapture from 'expo-screen-capture';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import * as TaskManager from 'expo-task-manager';
import { AppState, Platform, Vibration } from 'react-native';
import { DEFAULT_SCHEDULES, ENGINE_CONFIG, PRESETS, PRIVACY_CONFIG, SENSOR_CONFIG } from '../config';
import { ACTIVE_PROFILE_KEY, DEFAULT_PROFILES, PROFILE_STORAGE_KEY, ProtectionProfile } from '../config/profiles';
import { useViewShieldStore } from '../store/viewShieldStore';
import type { AccelerometerData, CamouflageType, EngineEventListener, EngineEventType, PatternType, ProtectionMode, ProtectionStrategy, ScheduleItem, ShakeAction } from '../types';
import { SmartSensorAI } from './ai/SmartSensorAI';
import AppDetection from './AppDetection';
import { ExpoLocationProvider } from './LocationProvider';
import PrivacyFilter from './PrivacyFilter';
import SensorManager from './SensorManager';
// OverlayModule artık Expo module formatında
import OverlayModule from '../../modules/overlay';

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
  private wifiCheckInterval: ReturnType<typeof setInterval> | null = null;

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
  private lastMaxOpacity = -1; // -1 to force first update
  private constantUpdateInterval: NodeJS.Timeout | null = null;
  private debugInterval: any = null;
  private isDebugMode = false;
  private currentDetectedPackage = "Unknown";

  // Profile System
  private activeProfileId: string = 'metro';
  private customProfiles: ProtectionProfile[] = [];



  // AI Service
  private smartSensorAI: SmartSensorAI;

  // State loading promise for race condition fix
  private stateLoadedPromise: Promise<void>;

  private constructor() {
    this.smartSensorAI = new SmartSensorAI(new ExpoLocationProvider());
    this.stateLoadedPromise = this.loadState();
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
        'viewShield_schedules',
        'viewShield_protectionStrategy',
        'viewShield_protectedApps'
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
      if (data['viewShield_protectedApps']) {
        try {
          const apps = JSON.parse(data['viewShield_protectedApps']);
          if (Array.isArray(apps)) {
            this.protectedApps = apps;
            useViewShieldStore.getState().setProtectedApps(apps);
            AppDetection.setProtectedApps(apps);
          }
        } catch (e) { console.warn('Failed to parse protected apps', e); }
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
    // Native servise senkronize et ve hemen uygula
    if (OverlayModule && Platform.OS === 'android') {
      console.log(`[ViewShieldEngine] Setting pattern to: ${pattern}`);
      OverlayModule.setSettings(pattern, this.patternColor).catch((e: any) =>
        console.warn('[ViewShieldEngine] Failed to sync pattern to native', e)
      );
      // Eğer overlay açıksa hemen güncelle
      if (this.isRunning) {
        OverlayModule.updateOverlay(this.lastMaxOpacity || 0.5, pattern, this.patternColor);
      }
    }
  }

  public getPattern() {
    return this.pattern;
  }

  public setProtectionMode(mode: ProtectionMode) {
    this.protectionMode = mode;
    this.emit('protectionModeChange', mode);
    useViewShieldStore.getState().setProtectionMode(mode);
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
    // console.log(`[ViewShieldEngine] Strategy Applied: ${this.protectionStrategy}, FaceTracking: ${this.faceTrackingEnabled}`);
  }

  public setPatternColor(color: string) {
    this.patternColor = color;
    this.emit('patternColorChange', color);
    AsyncStorage.setItem('viewShield_patternColor', color);
    // Native servise senkronize et
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.setSettings(this.pattern, color).catch((e: any) =>
        console.warn('[ViewShieldEngine] Failed to sync color to native', e)
      );
    }
  }

  public getPatternColor(): string {
    return this.patternColor;
  }

  // Duplicates removed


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

  // PROFILE SYSTEM METHODS
  public getProfiles(): ProtectionProfile[] {
    // Combine default and custom profiles
    return [...DEFAULT_PROFILES.filter(p => !p.isCustom), ...this.customProfiles];
  }

  public getActiveProfile(): ProtectionProfile | undefined {
    const allProfiles = this.getProfiles();
    return allProfiles.find(p => p.id === this.activeProfileId);
  }

  public getActiveProfileId(): string {
    return this.activeProfileId;
  }

  public async applyProfile(profileId: string) {
    const allProfiles = [...DEFAULT_PROFILES, ...this.customProfiles];
    const profile = allProfiles.find(p => p.id === profileId);

    if (!profile) {
      console.warn(`[ViewShieldEngine] Profile not found: ${profileId}`);
      return;
    }

    console.log(`[ViewShieldEngine] Applying profile: ${profile.name}`);

    // Apply all settings from profile
    this.activeProfileId = profileId;
    await this.setSensitivity(profile.sensitivity);
    this.setPattern(profile.pattern);
    this.setPatternColor(profile.patternColor);
    await this.setProtectionMode(profile.protectionMode);
    this.setProtectionStrategy(profile.protectionStrategy);

    // Save active profile
    await AsyncStorage.setItem(ACTIVE_PROFILE_KEY, profileId);

    // Emit event
    this.emit('profileChange', { profileId, profile });
    console.log(`[ViewShieldEngine] Profile applied successfully: ${profile.name}`);
  }

  public async saveCustomProfile(profile: ProtectionProfile) {
    // Ensure it's marked as custom
    profile.isCustom = true;

    // Remove existing custom profile with same id
    this.customProfiles = this.customProfiles.filter(p => p.id !== profile.id);
    this.customProfiles.push(profile);

    // Save to storage
    await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(this.customProfiles));
    console.log(`[ViewShieldEngine] Custom profile saved: ${profile.name}`);
  }

  public async deleteCustomProfile(profileId: string) {
    this.customProfiles = this.customProfiles.filter(p => p.id !== profileId);
    await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(this.customProfiles));

    // If deleted profile was active, switch to default
    if (this.activeProfileId === profileId) {
      await this.applyProfile('metro');
    }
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

  public isFaceTrackingEnabled(): boolean { return this.faceTrackingEnabled; }

  private async checkWifiStatus() {
    if (!this.wifiSafeMode) return;
    try {
      const state = await Network.getNetworkStateAsync();
      const wasWifiSafe = this.isWifiSafe;

      if (state.type === Network.NetworkStateType.WIFI && state.isConnected) {
        // Connected to WiFi - Safe Zone
        this.isWifiSafe = true;

        if (!wasWifiSafe) {
          console.log('[ViewShieldEngine] WiFi Safe Zone ACTIVATED - Protection disabled');
        }

        // Overlay'i gizle
        if (OverlayModule && Platform.OS === 'android') {
          OverlayModule.updateOverlay(0, 'none', '#000000');
          OverlayModule.hideOverlay();
        }

        this.emit('wifiSafeModeChange', { isWifiSafe: true });
        this.emit('angleUpdate', { angle: 0, isProtected: false, reason: 'WIFI_SAFE' });
        return;
      } else {
        this.isWifiSafe = false;

        if (wasWifiSafe) {
          console.log('[ViewShieldEngine] WiFi Safe Zone DEACTIVATED - Protection enabled');
          this.emit('wifiSafeModeChange', { isWifiSafe: false });
        }
      }
    } catch (e) {
      console.warn('[ViewShieldEngine] WiFi status check failed', e);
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
    useViewShieldStore.getState().setShieldActive(true);
    SensorManager.start();
    AppDetection.start();
    this.smartSensorAI.startAI(); // Phase 1: Initialize GPS/FFT
    this.activatePrivacyFilter();

    // WiFi Safe Mode - State yüklendikten sonra kontrol et
    this.stateLoadedPromise.then(() => {
      console.log(`[ViewShieldEngine] State loaded, wifiSafeMode=${this.wifiSafeMode}`);
      if (this.wifiSafeMode) {
        this.checkWifiStatus(); // İlk kontrol
        // Her 10 saniyede bir WiFi durumunu kontrol et
        this.wifiCheckInterval = setInterval(() => {
          this.checkWifiStatus();
        }, 10000);
        console.log('[ViewShieldEngine] WiFi safe mode monitoring started');
      }
    });

    // Battery optimization: REMOVED for System Overlay support.
    // We now keep sensors ACTIVE even in background to drive the overlay.
    // The Service in Android will handle its own lifecycle if needed, 
    // but here we just need to keep generating data.

    // Check permission just in case
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.checkPermission().then((hasPermission: boolean) => {
        if (!hasPermission) {
          // console.log('[ViewShieldEngine] Overlay Permission NOT granted. Requesting...');
          OverlayModule.requestPermission();
        }
      }).catch((e: any) => console.warn('[ViewShieldEngine] Overlay check failed', e));
    }

    // Listen to App Detection
    AppDetection.on('appChange', (packageName: string) => {
      const isProtected = AppDetection.isProtected(packageName);
      this.currentDetectedPackage = packageName;
      useViewShieldStore.getState().setActiveAppPackage(packageName);
      // console.log(`[ViewShieldEngine] App Changed: ${packageName}, Protected: ${isProtected}`);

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
      }
    });

    this.startHeartbeat();

    // Bağımsız koruma servisini başlat (Autonomous mode)
    if (OverlayModule && Platform.OS === 'android') {
      // Önce ayarları native'e gönder
      console.log(`[ViewShieldEngine] Syncing settings to native - Pattern: ${this.pattern}, Color: ${this.patternColor}`);
      OverlayModule.setSettings(this.pattern, this.patternColor)
        .then(() => {
          // Korunan uygulamaları native'e gönder
          return OverlayModule.setProtectedApps(this.protectedApps);
        })
        .then(() => {
          // Sonra servisi başlat
          return OverlayModule.startProtectionService();
        })
        .then(() => {
          console.log('[ViewShieldEngine] Autonomous protection service started');
        })
        .catch(e => console.warn('[ViewShieldEngine] Failed to start autonomous service', e));
    }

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
    useViewShieldStore.getState().setShieldActive(false);
    this.panicMode = false;

    // Remove AppState listener for battery optimization
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    // Hide Overlay and stop autonomous service
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.stopProtectionService().catch(e => console.warn('Failed to stop service', e));
      OverlayModule.hideOverlay();
    }

    // Stop sensor services
    SensorManager.stop();
    AppDetection.stop();
    this.smartSensorAI.stopAI();

    // Clear ALL sensor listeners
    Accelerometer.removeAllListeners();
    Gyroscope.removeAllListeners();

    // Force privacy to OFF
    const offState = { left: 0, right: 0, top: 0, bottom: 0 };
    PrivacyFilter.applyPrivacyFilter(offState);

    // Emit to UI
    this.emit('angleUpdate', { angle: 0, isProtected: false });

    // Stop WiFi check interval
    if (this.wifiCheckInterval) {
      clearInterval(this.wifiCheckInterval);
      this.wifiCheckInterval = null;
    }

    // Stop Heartbeat
    Location.stopLocationUpdatesAsync(HEARTBEAT_TASK).catch(e => console.log('Error stopping heartbeat', e));
  }

  public setSensitivity(sensitivity: number) {
    this.sensitivity = sensitivity;
    AsyncStorage.setItem('viewShield_sensitivity', sensitivity.toString());
  }

  public setProtectedApps(apps: string[]) {
    this.protectedApps = apps;
    useViewShieldStore.getState().setProtectedApps(apps);
    AppDetection.setProtectedApps(apps);
    AsyncStorage.setItem('viewShield_protectedApps', JSON.stringify(apps)).catch(e => console.warn('Failed to save protected apps', e));

    // Native servise de gönder (Autonomous mode için)
    if (OverlayModule && Platform.OS === 'android') {
      OverlayModule.setProtectedApps(apps).catch(e => console.warn('Failed to send protected apps to native', e));
    }
  }

  public addProtectedApp(packageName: string) {
    if (!this.protectedApps.includes(packageName)) {
      this.setProtectedApps([...this.protectedApps, packageName]);
    }
  }

  public removeProtectedApp(packageName: string) {
    this.setProtectedApps(this.protectedApps.filter(p => p !== packageName));
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  // PANIC MODE - Shake to Max
  public triggerPanic() {
    const now = Date.now();
    if (now - this.lastShakeTime > 2000) { // Debounce shakes
      this.lastShakeTime = now;

      console.log(`[ViewShieldEngine] Shake detected! Action: ${this.shakeAction}`);

      // Check configured action
      switch (this.shakeAction) {
        case 'none':
          // Do nothing on shake
          console.log('[ViewShieldEngine] Shake action is NONE, ignoring');
          return;

        case 'toggle':
          // Toggle protection on/off
          Vibration.vibrate([0, 100]); // Short vibrate
          if (this.dndMode) {
            this.disableDND();
            console.log('[ViewShieldEngine] Toggle: Protection ENABLED');
          } else {
            this.enableDND();
            console.log('[ViewShieldEngine] Toggle: Protection DISABLED (DND)');
          }
          this.emit('shakeDetected', { action: 'toggle', dndEnabled: this.dndMode });
          break;

        case 'panic':
        case 'max_privacy':
          // Max privacy mode - full coverage
          Vibration.vibrate([0, 200, 100, 200]); // Double vibrate to confirm panic
          this.panicMode = true;
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          this.emit('shakeDetected', { panicMode: true });
          console.log('[ViewShieldEngine] PANIC MODE ACTIVATED!');

          // Also update native overlay immediately
          if (OverlayModule && Platform.OS === 'android') {
            OverlayModule.updateOverlay(1.0, this.pattern, this.patternColor);
          }

          // Reset after 5 seconds
          setTimeout(() => {
            this.panicMode = false;
            console.log('[ViewShieldEngine] Panic mode ended');
          }, 5000);
          break;

        case 'camouflage':
          // Toggle camouflage on shake
          Vibration.vibrate([0, 150]);
          this.setCamouflageActive(!this.isCamouflaged);
          console.log(`[ViewShieldEngine] Camouflage: ${this.isCamouflaged ? 'ON' : 'OFF'}`);
          break;

        default:
          console.warn(`[ViewShieldEngine] Unknown shakeAction: ${this.shakeAction}`);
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

        // 1. APPLY EMA SMOOTHING - Reduces flicker while walking
        this.smoothedAccel.x += ENGINE_CONFIG.smoothFactor * (x - this.smoothedAccel.x);
        this.smoothedAccel.y += ENGINE_CONFIG.smoothFactor * (y - this.smoothedAccel.y);
        this.smoothedAccel.z += ENGINE_CONFIG.smoothFactor * (z - this.smoothedAccel.z);

        const sx = this.smoothedAccel.x;
        const sy = this.smoothedAccel.y;
        const sz = this.smoothedAccel.z;

        // Calculate angle early
        const angle = this.calculateTiltAngle(sx, sy, sz);

        // 2. SHAKE DETECTION & PANIC TRIGGER (Highest Priority)
        // Check for shake regardless of anything else.
        if (this.detectShake(x, y, z)) {
          this.triggerPanic();
          return; // Skip normal processing
        }

        // 3. PANIC MODE STATE CHECK (Overrides everything)
        if (this.panicMode) {
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          this.emit('shakeDetected', { panicMode: true });
          return;
        }

        // 4. SAFE APP / DND CHECK (If allowed app, stop here)
        // If we are in a "Safe App", we do NOT apply Face or Tilt protection.
        // Unless Panic Mode found above.
        const dndStatus = this.getDNDStatus();
        if (dndStatus.enabled) {
          // If enabled explicitly or by App Detection - HIDE OVERLAY
          this.emit('angleUpdate', { angle: 0, isProtected: false });

          // FIX: Update overlay to zero when DND is active
          if (OverlayModule && Platform.OS === 'android') {
            OverlayModule.updateOverlay(0, 'none', '#000000');
          }
          return;
        }

        // 2.5 LANDSCAPE DETECTION (Auto-Pause)
        // Kept for manual DND toggle behavior if NOT in safe app
        const isLandscapeNow = Math.abs(sx) > 0.75;
        const now = Date.now();

        if (isLandscapeNow !== this.isLandscape) {
          if (now - this.landscapeDebounceTime > 1000) {
            this.isLandscape = isLandscapeNow;
            this.landscapeDebounceTime = now;
            if (this.isLandscape) {
              this.enableDND();
              return; // DND just enabled, exit
            } else {
              this.disableDND();
            }
          }
        } else {
          this.landscapeDebounceTime = now;
        }

        // 5. FACE TRACKING CHECK (High Priority after Safe App)
        if (this.faceTrackingEnabled && !this.hasFace) {
          PrivacyFilter.applyPrivacyFilter({ left: 1, right: 1, top: 1, bottom: 1 });
          this.emit('angleUpdate', { angle: 0, isProtected: true, reason: 'NO_FACE' });
          return;
        }

        // 6. WIFI SAFE MODE
        if (this.isWifiSafe) {
          // If wifi safe, maybe just reduce opacity?
          // Or treated same as DND? 
          // Implementation kept simple: reduce influence or continue.
          // Current logic was: emit angle but continue?
          // if (Math.random() < 0.05) console.log('[ViewShieldEngine] Wifi Safe (Reduced)');
        }

        // Note: Panic mode is already checked above at line 727, this is redundant
        // Removed duplicate panic mode check

        // --- AI CONTEXT AWARENESS & GRIP ANALYSIS ---
        // Feed data to SmartSensorAI
        const aiContext = this.smartSensorAI.addSample(accelerometerData);
        useViewShieldStore.getState().setMode(aiContext);
        const baselineOffset = this.smartSensorAI.getBaselineOffset();
        const suggestedDensity = this.smartSensorAI.getSuggestedDensity();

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

        // Sync to Zustand Store (Throttling handled by UI selector or we can throttle here too)
        // Ideally, we just update the store. Components will re-render only if selected state changes.
        // We can use a simplified throttle here to avoid 60fps store updates if desired, 
        // but Zustand is fast. Let's start with direct update.
        useViewShieldStore.getState().setAngleData(angle, isProtected, aiContext);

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

        // --- UPDATE SYSTEM OVERLAY (Optimized Throttling) ---
        const overlayTime = Date.now();
        const maxOpacity = Math.max(privacyState.left, privacyState.right, privacyState.top, privacyState.bottom);

        // Throttling Logic:
        // 1. Hard limit: Max 10 updates per second (100ms) to prevent bridge overload
        // 2. Value check: Only update if opacity changed significantly (> 0.05)
        // 3. Exception: Always update immediately if hitting 0 (clear) or 1 (panic)

        const isTime = overlayTime - this.lastOverlayUpdate > 100;
        const isValueChanged = Math.abs(maxOpacity - this.lastMaxOpacity) > 0.05;
        const isCritical = maxOpacity === 0 || maxOpacity === 1 || (maxOpacity > 0 && this.lastMaxOpacity === 0);

        if (OverlayModule && Platform.OS === 'android') {
          if (isTime && (isValueChanged || isCritical)) {
            this.lastOverlayUpdate = overlayTime;
            this.lastMaxOpacity = maxOpacity;

            OverlayModule.updateOverlay(
              maxOpacity,
              this.pattern || 'black',
              this.patternColor || '#000000'
            );
          }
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
