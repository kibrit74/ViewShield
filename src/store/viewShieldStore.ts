import { create } from 'zustand';
import { UserContext } from '../services/ai/SmartSensorAI';

interface ViewShieldState {
    isShieldActive: boolean;
    currentMode: UserContext;
    privacyOpacity: number; // 0.0 to 1.0
    activeAppPackage: string | null;
    protectedApps: string[];

    // Actions
    setShieldActive: (active: boolean) => void;
    setMode: (mode: UserContext) => void;
    setPrivacyOpacity: (opacity: number) => void;
    setActiveAppPackage: (pkg: string | null) => void;
    setProtectedApps: (apps: string[]) => void;
    setProtectionMode: (mode: any) => void;
    setAngleData: (angle: number, isProtected: boolean, aiContext: any) => void;
}

export const useViewShieldStore = create<ViewShieldState>((set) => ({
    isShieldActive: false,
    currentMode: 'UNKNOWN',
    privacyOpacity: 0.8,
    activeAppPackage: null,
    protectedApps: [],

    setShieldActive: (active) => set({ isShieldActive: active }),
    setMode: (mode) => set({ currentMode: mode }),
    setPrivacyOpacity: (opacity) => set({ privacyOpacity: opacity }),
    setActiveAppPackage: (pkg) => set({ activeAppPackage: pkg }),
    setProtectedApps: (apps) => set({ protectedApps: apps }),
    setProtectionMode: (_mode) => set({}),
    setAngleData: (_angle, _isProtected, _aiContext) => set({}),
}));
