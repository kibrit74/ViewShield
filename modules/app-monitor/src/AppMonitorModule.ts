import { NativeModule, requireNativeModule } from 'expo';

import { AppMonitorModuleEvents } from './AppMonitor.types';

declare class AppMonitorModule extends NativeModule<AppMonitorModuleEvents> {
  getCurrentApp(): string | null;
  hasPermission(): boolean;
  requestPermission(): void;
}

// This call loads the native module object from the JSI.
let module: AppMonitorModule;
try {
  module = requireNativeModule<AppMonitorModule>('AppMonitor');
} catch (e) {
  console.warn('[AppMonitor] Native module not found, using mock. (Are you running in Expo Go?)');
  module = {
    getCurrentApp: () => 'com.viewshield.demo', // Mock dummy app that we can protect
    hasPermission: () => true, // Access allowed in mock
    requestPermission: () => { },
    addListener: () => { },
    removeListeners: () => { },
  } as any;
}

export default module;
