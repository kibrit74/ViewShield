import AsyncStorage from '@react-native-async-storage/async-storage';
import AppMonitor from '../../modules/app-monitor';

// Simple EventEmitter implementation
class EventEmitter {
  private events: { [key: string]: any } = {};

  on(event: string, listener: (...args: any[]) => void): void {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(listener);
  }

  emit(event: string, ...args: any[]): void {
    const listeners = this.events[event];
    if (listeners) {
      listeners.forEach((listener: (...args: any[]) => void) => {
        listener(...args);
      });
    }
  }
}

const CHECK_INTERVAL = 2000; // Check every 2 seconds

class AppDetection extends EventEmitter {
  private static instance: AppDetection;
  private intervalId: any = null;
  private currentPackageName: string | null = null;
  private protectedApps: string[] = []; // List of package names to protect

  // User methods to manage the list
  public getProtectedApps() { return this.protectedApps; }

  public addProtectedApp(packageName: string) {
    if (!this.protectedApps.includes(packageName)) {
      this.protectedApps.push(packageName);
      this.saveProtectedApps();
    }
  }

  public removeProtectedApp(packageName: string) {
    this.protectedApps = this.protectedApps.filter(p => p !== packageName);
    this.saveProtectedApps();
  }

  public isProtected(packageName: string): boolean {
    // If list is empty, treat ALL apps as protected (Default behavior)
    if (this.protectedApps.length === 0) return true;
    // Always protect the host app in dev/demo mode
    if (packageName === 'com.viewshield.demo') return true;
    return this.protectedApps.includes(packageName);
  }

  private constructor() {
    super();
    this.loadProtectedApps();
  }

  private async loadProtectedApps() {
    // Check if running in a browser-like environment (Web or Expo Go Web)
    // OR just use a try-catch that silences the specific ReferenceError
    try {
      // @ts-ignore
      if (typeof window === 'undefined') return;

      const stored = await AsyncStorage.getItem('viewshield_protected_apps');
      if (stored) {
        this.protectedApps = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to load protected apps', e);
    }
  }

  private async saveProtectedApps() {
    try {
      await AsyncStorage.setItem('viewshield_protected_apps', JSON.stringify(this.protectedApps));
    } catch (e) {
      console.warn('Failed to save protected apps', e);
    }
  }

  public static getInstance(): AppDetection {
    if (!AppDetection.instance) {
      AppDetection.instance = new AppDetection();
    }
    return AppDetection.instance;
  }

  public start() {
    if (this.intervalId) return;

    console.log('[AppDetection] Starting monitoring service...');
    this.intervalId = setInterval(() => {
      this.checkCurrentApp();
    }, CHECK_INTERVAL);
  }

  private checkCurrentApp() {
    try {
      const hasPerm = this.hasPermission();
      if (!hasPerm) {
        console.log('[AppDetection] Missing usage stats permission');
        this.emit('permissionMissing');
        return;
      }

      const packageName = AppMonitor.getCurrentApp();
      if (packageName && packageName !== this.currentPackageName) {
        console.log('[AppDetection] App changed:', packageName);
        this.currentPackageName = packageName;
        this.emit('appChange', packageName);
      }
    } catch (e) {
      console.error('[AppDetection] Error checking app:', e);
    }
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public hasPermission(): boolean {
    try {
      return AppMonitor.hasPermission();
    } catch (e) {
      console.warn('[AppDetection] hasPermission not implemented or failed', e);
      return false;
    }
  }

  public requestPermission() {
    try {
      AppMonitor.requestPermission();
    } catch (e) {
      console.error('[AppDetection] Error requesting permission:', e);
    }
  }
}

export default AppDetection.getInstance();
