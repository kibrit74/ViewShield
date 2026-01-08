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
    this.intervalId = setInterval(() => {
      this.isProtectedApp = !this.isProtectedApp;
      const currentApp = this.isProtectedApp ? 'com.bank.app' : 'com.unprotected.app';
      this.emit('appChange', currentApp);
    }, MOCK_INTERVAL);
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
}

export default AppDetection.getInstance();
