import { NativeModule, requireNativeModule } from 'expo';

import { AppMonitorModuleEvents } from './AppMonitor.types';

declare class AppMonitorModule extends NativeModule<AppMonitorModuleEvents> {
  getCurrentApp(): string | null;
  hasPermission(): boolean;
  requestPermission(): void;
}

// This call loads the native module object from the JSI.
export default requireNativeModule<AppMonitorModule>('AppMonitor');
