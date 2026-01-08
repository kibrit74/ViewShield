
class EventEmitter {
    private events: { [key: string]: any } = {};

    on(event: string, listener: (...args: any[]) => void): void {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(listener);
    }

    off(event: string, listener: (...args: any[]) => void): void {
        const listeners = this.events[event];
        if (listeners) {
            this.events[event] = listeners.filter((l: any) => l !== listener);
        }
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

const BASE_ANGLE = 15; // degrees
const MAX_ANGLE = 45;  // degrees
const MIN_OPACITY = 0.2;

class PrivacyFilter extends EventEmitter {
  private static instance: PrivacyFilter;

  private constructor() {
    super();
  }

  public static getInstance(): PrivacyFilter {
    if (!PrivacyFilter.instance) {
      PrivacyFilter.instance = new PrivacyFilter();
    }
    return PrivacyFilter.instance;
  }

  public calculatePrivacyLevel(angle: number, sensitivity: number): number {
    const adjustedBase = BASE_ANGLE * sensitivity;
    const adjustedMax = MAX_ANGLE * sensitivity;

    if (angle <= adjustedBase) {
      return 1.0; // Full visibility
    } else if (angle >= adjustedMax) {
      return MIN_OPACITY; // Minimum visibility
    } else {
      const range = adjustedMax - adjustedBase;
      const position = angle - adjustedBase;
      return 1.0 - ((position / range) * (1.0 - MIN_OPACITY));
    }
  }

  public applyPrivacyFilter(level: number) {
    this.emit('privacyChange', level);
  }
}

export default PrivacyFilter.getInstance();
