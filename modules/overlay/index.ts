import { NativeModules, Platform } from 'react-native';

const { ViewShieldOverlay } = NativeModules;

export interface OverlayInterface {
    checkPermission(): Promise<boolean>;
    requestPermission(): void;
    updateOverlay(opacity: number, pattern: string, color: string): void;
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
    hideOverlay: () => {
        if (Platform.OS === 'android') {
            ViewShieldOverlay?.hideOverlay();
        }
    }
};

export default OverlayModule;
