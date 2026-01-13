import { create } from 'zustand';
import { CamouflageType, PatternType, ProtectionMode, ShakeAction } from '../types';

// UserContext type - defined locally to avoid circular imports
export type UserContext = 'TABLE' | 'HOLDING' | 'WALKING' | 'TRANSPORT' | 'BED' | 'SNATCH' | 'POCKET' | 'UNKNOWN';

interface ViewShieldState {
    // Engine State
    isEnabled: boolean;
    protectionMode: ProtectionMode;
    sensitivity: number;
    activeApps: string[];

    // Sensor State
    angle: number;
    isProtected: boolean;
    hasFace: boolean;

    // AI Context
    aiContext: UserContext;

    // Settings
    pattern: PatternType;
    camouflageType: CamouflageType;
    shakeAction: ShakeAction;
    dndActive: boolean;
    dndEndTime: number | null;

    // Actions
    setAngleData: (angle: number, isProtected: boolean, context: UserContext) => void;
    setIsEnabled: (enabled: boolean) => void;
    setProtectionMode: (mode: ProtectionMode) => void;
    setDndState: (active: boolean, endTime: number | null) => void;
    setHasFace: (hasFace: boolean) => void;
}

export const useViewShieldStore = create<ViewShieldState>((set) => ({
    // Initial State
    isEnabled: false,
    protectionMode: 'generated',
    sensitivity: 1.0,
    activeApps: [],

    angle: 0,
    isProtected: false,
    hasFace: true,

    aiContext: 'UNKNOWN',

    pattern: 'lines',
    camouflageType: 'black',
    shakeAction: 'max_privacy',
    dndActive: false,
    dndEndTime: null,

    // Actions
    setAngleData: (angle, isProtected, context) => set({ angle, isProtected, aiContext: context }),
    setIsEnabled: (enabled) => set({ isEnabled: enabled }),
    setProtectionMode: (mode) => set({ protectionMode: mode }),
    setDndState: (active, endTime) => set({ dndActive: active, dndEndTime: endTime }),
    setHasFace: (hasFace) => set({ hasFace }),
}));
