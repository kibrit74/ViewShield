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

  public setProtectedApps(apps: string[]) {
    this.protectedApps = apps;
  }

  public isProtected(packageName: string): boolean {
    // "Unknown" is never protected unless explicitly added (unlikely)
    if (!packageName || packageName === "Unknown") return false;

    // If list is empty, treat ALL apps as protected (Default behavior)
    // BUT user complained "Logic is garbage". Maybe they prefer NOTHING protected by default?
    // User said: "I must select which app to protect from list".
    // This implies default should be NONE.
    // Changing default behavior: Empty list = No Protection (except self).
    if (this.protectedApps.length === 0) {
      // If empty, only protect SELF
      return packageName === 'com.viewshield.demo' || packageName.includes('viewshield');
    }

    // Always protect the host app
    if (packageName === 'com.viewshield.demo' || packageName.includes('viewshield')) return true;

    return this.protectedApps.includes(packageName);
  }

  private constructor() {
    super();
    // this.loadProtectedApps(); // Managed by ViewShieldEngine now
  }

  // Persistence removed - Managed by ViewShieldEngine

  public static getInstance(): AppDetection {
    if (!AppDetection.instance) {
      AppDetection.instance = new AppDetection();
    }
    return AppDetection.instance;
  }

  public start() {
    if (this.intervalId) return;

    console.log('[AppDetection] Starting monitoring service...');

    // Initial check for permission silently
    if (!this.hasPermission()) {
      console.log('[AppDetection] Permission missing on start. Waiting for user action.');
      this.emit('permissionMissing');
    }

    this.intervalId = setInterval(() => {
      this.checkCurrentApp();
    }, CHECK_INTERVAL);
  }

  private checkCurrentApp() {
    try {
      // Check permission without requesting it
      const hasPerm = this.hasPermission();
      if (!hasPerm) {
        // If we lost permission, just emit and return. Do NOT loop request.
        // console.log('[AppDetection] Missing usage stats permission (Loop)');
        this.emit('permissionMissing');
        return;
      }

      const packageName = AppMonitor.getCurrentApp();
      if (packageName) {
        // If we found a package, update it
        if (packageName !== this.currentPackageName) {
          console.log('[AppDetection] App changed:', packageName);
          this.currentPackageName = packageName;
          this.emit('appChange', packageName);
        }
      } else {
        // If package is null, we might be in launcher or unknown.
        // Keep last known? Or switch to "Unknown"?
        // Safe bet: switch to "Unknown" so we don't protect random stuff if user wants strict list.
        if (this.currentPackageName !== "Unknown") {
          this.currentPackageName = "Unknown";
          this.emit('appChange', "Unknown");
        }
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
