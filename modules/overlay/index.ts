import { NativeModules, Platform } from 'react-native';

const { ViewShieldOverlay } = NativeModules;

export interface OverlayInterface {
    checkPermission(): Promise<boolean>;
    requestPermission(): void;
    updateOverlay(opacity: number, pattern: string, color: string): void;
    updateDebug(enabled: boolean, text: string): void;
    hideOverlay(): void;
}

const OverlayModule: OverlayInterface = {
    checkPermission: async () => {
        if (Platform.OS !== 'android') return false;
        return await ViewShieldOverlay?.checkPermission() || false;
    },
    requestPermission: () => {
        if (Platform.OS === 'android') {
            ViewShieldOverlay?.requestPermission();
        }
    },
    updateOverlay: (opacity, pattern, color) => {
        if (Platform.OS === 'android') {
            ViewShieldOverlay?.updateOverlay(opacity, pattern, color);
        }
    },
    updateDebug: (enabled, text) => {
        if (Platform.OS === 'android') {
            ViewShieldOverlay?.updateDebug(enabled, text);
        }
    },
    hideOverlay: () => {
        if (Platform.OS === 'android') {
            ViewShieldOverlay?.hideOverlay();
        }
    }
};

export default OverlayModule;
