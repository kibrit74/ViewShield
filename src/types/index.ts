/**
 * ViewShield Type Definitions
 * Centralized types for better code quality
 */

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
export type EngineEventType = 'angleUpdate' | 'shakeDetected' | 'patternChange' | 'dndChange';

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
export type PatternType = 'lines' | 'dots' | 'grid' | 'solid';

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
