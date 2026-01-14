// Expo modules API ile native overlay modülüne erişim
import { requireNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

// Native modülü Expo formatında import et
const NativeOverlayModule = Platform.OS === 'android'
    ? requireNativeModule('OverlayModule')
    : null;

export interface OverlayInterface {
    checkPermission(): Promise<boolean>;
    requestPermission(): void;
    openOverlaySettings(): void;
    updateOverlay(opacity: number, pattern: string, color: string): void;
    updateDebug(enabled: boolean, text: string): void;
    hideOverlay(): void;
    setProtectedApps(apps: string[]): Promise<boolean>;
    startProtectionService(): Promise<boolean>;
    stopProtectionService(): Promise<boolean>;
    setSettings(pattern: string, color: string): Promise<boolean>;
}

const OverlayModule: OverlayInterface = {
    checkPermission: async () => {
        if (Platform.OS !== 'android' || !NativeOverlayModule) return false;
        try {
            return await NativeOverlayModule.checkPermission() || false;
        } catch (e) {
            console.warn('[OverlayModule] checkPermission error:', e);
            return false;
        }
    },
    requestPermission: () => {
        if (Platform.OS === 'android' && NativeOverlayModule) {
            NativeOverlayModule.requestPermission();
        }
    },
    openOverlaySettings: () => {
        if (Platform.OS === 'android' && NativeOverlayModule) {
            NativeOverlayModule.requestPermission();
        }
    },
    updateOverlay: (opacity, pattern, color) => {
        if (Platform.OS === 'android' && NativeOverlayModule) {
            NativeOverlayModule.updateOverlay(opacity, pattern, color);
        }
    },
    updateDebug: (enabled, text) => {
        if (Platform.OS === 'android' && NativeOverlayModule) {
            NativeOverlayModule.updateDebug(enabled, text);
        }
    },
    hideOverlay: () => {
        if (Platform.OS === 'android' && NativeOverlayModule) {
            NativeOverlayModule.hideOverlay();
        }
    },
    setProtectedApps: async (apps: string[]) => {
        if (Platform.OS !== 'android' || !NativeOverlayModule) return false;
        try {
            return await NativeOverlayModule.setProtectedApps(apps) || false;
        } catch (e) {
            console.warn('[OverlayModule] setProtectedApps error:', e);
            return false;
        }
    },
    startProtectionService: async () => {
        if (Platform.OS !== 'android' || !NativeOverlayModule) return false;
        try {
            return await NativeOverlayModule.startProtectionService() || false;
        } catch (e) {
            console.warn('[OverlayModule] startProtectionService error:', e);
            return false;
        }
    },
    stopProtectionService: async () => {
        if (Platform.OS !== 'android' || !NativeOverlayModule) return false;
        try {
            return await NativeOverlayModule.stopProtectionService() || false;
        } catch (e) {
            console.warn('[OverlayModule] stopProtectionService error:', e);
            return false;
        }
    },
    setSettings: async (pattern: string, color: string) => {
        if (Platform.OS !== 'android' || !NativeOverlayModule) return false;
        try {
            return await NativeOverlayModule.setSettings(pattern, color) || false;
        } catch (e) {
            console.warn('[OverlayModule] setSettings error:', e);
            return false;
        }
    }
};

export default OverlayModule;

