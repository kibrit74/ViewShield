/**
 * ViewShield Type Definitions
 * Centralized types for better code quality
 */

// AI Context Types
export type UserContext = 'TABLE' | 'HOLDING' | 'WALKING' | 'TRANSPORT' | 'BED' | 'SNATCH' | 'POCKET' | 'UNKNOWN';

// Privacy State
export interface PrivacyState {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

// Sensor Data
export interface AccelerometerData {
    x: number;
    y: number;
    z: number;
}

export interface GyroscopeData {
    x: number;
    y: number;
    z: number;
}

// Engine Events
export type EngineEventType = 'angleUpdate' | 'shakeDetected' | 'patternChange' | 'dndChange' | 'protectionModeChange'
    | 'patternColorChange'
    | 'scheduleActivated'
    | 'camouflageTypeChange'
    | 'camouflageActiveChange'
    | 'protectionStrategyChange'
    | 'profileChange'
    | 'wifiSafeModeChange';

export interface AngleUpdateData {
    angle: number;
    isProtected: boolean;
}

export interface DNDStatusData {
    enabled: boolean;
    endTime: number | null;
    remainingMs: number | null;
}

// Pattern Types
export type PatternType = 'lines' | 'noise' | 'text' | 'glitch' | 'black' | 'dots' | 'gradient' | 'privacy_lines' | 'privacy_gradient' | 'frosted_privacy';

// Protection Mode (full screen vs directional)
export type ProtectionMode = 'full' | 'directional';

// Protection Strategy (Hybrid, Gyro Only, Face Only)
export type ProtectionStrategy = 'hybrid' | 'gyro_only' | 'face_only';

// Camouflage Types
export type ShakeAction = 'max_privacy' | 'camouflage' | 'none' | 'toggle' | 'panic';
export type CamouflageType = 'black' | 'spreadsheet' | 'reader' | 'browser' | 'calculator';

// Preset Configuration
export interface PresetConfig {
    name: string;
    icon: string;
    sensitivity: number;
    enabled: boolean;
    description: string;
}

export type PresetType = 'metro' | 'office' | 'home';

// App Data
export interface AppData {
    id: string;
    name: string;
    route?: string;
    translationKey?: string;
}

// Engine Configuration
export interface EngineConfig {
    smoothFactor: number;
    shakeThreshold: number;
    shakeCooldownMs: number;
    panicDurationMs: number;
    tableGyroThreshold: number;
    motionGyroThreshold: number;
    readingModeStabilityThreshold: number;
    readingModeReduction: number;
}

export interface ScheduleItem {
    id: string;
    startTime: string; // HH:mm
    endTime: string;   // HH:mm
    days: number[];    // 0-6 (0 = Sunday)
    enabled: boolean;
    preset: PresetType;
}

export type EngineEventListener = (data: any) => void;
