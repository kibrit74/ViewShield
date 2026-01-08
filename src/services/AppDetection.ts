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


const MOCK_INTERVAL = 5000; // 5 seconds

class AppDetection extends EventEmitter {
  private static instance: AppDetection;
  private intervalId: any = null;
  private isProtectedApp = false;

  private constructor() {
    super();
  }

  public static getInstance(): AppDetection {
    if (!AppDetection.instance) {
      AppDetection.instance = new AppDetection();
    }
    return AppDetection.instance;
  }

  public start() {
    // For testing purposes, we emit that we are in a protected app immediately
    // and do NOT toggle it off. This allows testing the sensor logic uninterrupted.
    setTimeout(() => {
      this.isProtectedApp = true;
      this.emit('appChange', 'com.bank.app');
    }, 100);
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}

export default AppDetection.getInstance();
