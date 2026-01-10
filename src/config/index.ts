/**
 * ViewShield Configuration Constants
 * All magic numbers and thresholds in one place
 */

import type { EngineConfig, PresetConfig, PresetType } from '../types';

// Engine Configuration
export const ENGINE_CONFIG: EngineConfig = {
    // EMA Smoothing - Lower = smoother, less flicker
    smoothFactor: 0.15,

    // Shake Detection
    shakeThreshold: 2.5,      // G-force threshold
    shakeCooldownMs: 500,     // Minimum time between shakes

    // Panic Mode
    panicDurationMs: 5000,    // Auto-reset after 5 seconds

    // Gyroscope Thresholds (rad/s)
    tableGyroThreshold: 0.04,    // Below = phone on table
    motionGyroThreshold: 2.5,    // Above = walking/running

    // Reading Mode
    readingModeStabilityThreshold: 4,  // Counter threshold
    readingModeReduction: 0.7,         // 30% reduction (1 - 0.3)
};

// Privacy Filter Configuration
export const PRIVACY_CONFIG = {
    // X-axis threshold (side viewing)
    baseThresholdX: 0.15,     // ~8.5 degrees
    multiplierX: 3.8,

    // Y-axis threshold (top/bottom viewing)
    baseThresholdY: 0.65,     // More tolerance
    multiplierY: 2.0,

    // Default protection mode: 'full' = entire screen, 'directional' = side-based
    defaultProtectionMode: 'full' as const,
};

// Preset Configurations
export const PRESETS: Record<PresetType, PresetConfig> = {
    metro: {
        name: 'Metro',
        icon: 'tram.fill',
        sensitivity: 0.6,
        enabled: true,
        description: 'Sıkı koruma',
    },
    office: {
        name: 'Ofis',
        icon: 'briefcase.fill',
        sensitivity: 0.75,
        enabled: true,
        description: 'Rahat mod',
    },
    home: {
        name: 'Ev',
        icon: 'house.fill',
        sensitivity: 0,
        enabled: false,
        description: 'Koruma kapalı',
    },
};

// DND Duration Options (in minutes)
export const DND_DURATIONS = {
    short: 30,
    medium: 60,
    indefinite: null,
};

// Schedule Configuration
export const SCHEDULE_CONFIG = {
    CHECK_INTERVAL: 60 * 1000,
};

// Camouflage Options
export const CAMOUFLAGE_OPTIONS = [
    { id: 'black', label: 'Siyah Ekran', icon: '⚫' },
    { id: 'spreadsheet', label: 'E-Tablo', icon: '📊' },
    { id: 'reader', label: 'E-Kitap', icon: '📖' },
    { id: 'browser', label: 'Haber Sitesi', icon: '🌐' },
] as const;

// Sensor Configuration
export const SENSOR_CONFIG = {
    updateIntervalMs: 100,    // Sensor read rate
    stabilityMaxCounter: 15,  // Max stability confidence
    stabilityDecayRate: 1,    // How fast stability decreases
};

// UI Constants
export const UI_CONFIG = {
    // Angle color thresholds
    angleGreenMax: 15,
    angleYellowMax: 25,

    // Overlay
    overlayHideThreshold: 0.08,
    smoothingIntervalMs: 32,    // ~30fps

    // Animation speeds
    showSpeed: 0.3,
    hideSpeed: 0.25,
    normalHideSpeed: 0.15,
};

// Pattern Color Options
export const PATTERN_COLORS = [
    { name: 'Siyah', value: '#000000' },
    { name: 'Gri', value: '#333333' },
    { name: 'Lacivert', value: '#1a1a2e' },
    { name: 'Mor', value: '#4a0080' },
    { name: 'Yeşil', value: '#004d00' },
    { name: 'Kırmızı', value: '#800000' },
];

// Schedule Configuration (for auto-mode switching)
export interface ScheduleItem {
    id: string;
    enabled: boolean;
    startTime: string;  // HH:mm format
    endTime: string;    // HH:mm format
    preset: PresetType;
    days: number[];     // 0=Sun, 1=Mon, ..., 6=Sat
}

export const DEFAULT_SCHEDULES: ScheduleItem[] = [
    {
        id: 'morning-commute',
        enabled: false,
        startTime: '08:00',
        endTime: '09:00',
        preset: 'metro',
        days: [1, 2, 3, 4, 5], // Weekdays
    },
    {
        id: 'evening-commute',
        enabled: false,
        startTime: '18:00',
        endTime: '19:00',
        preset: 'metro',
        days: [1, 2, 3, 4, 5], // Weekdays
    },
];
