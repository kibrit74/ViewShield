
interface PrivacyState {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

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

// Reduced from 0.20 to start protection sooner for X
const BASE_THRESHOLD_X = 0.15; // ~8.5 degrees start

// Y-axis: Users hold phone tilted back ~30-45 degrees naturally.
// Gravity Y is not 1.0, it's less.
// We need a very loose threshold for Y to avoid accidental blocking while reading.
const BASE_THRESHOLD_Y = 0.65; // Much higher tolerance for Top/Bottom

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

  public calculatePrivacyState(ax: number, ay: number, az: number, sensitivity: number): PrivacyState {
    // Normalization: 
    // sensitivity is usually 1.0. If "More Sensitive", maybe 1.5?
    // We divide val by sensitivity? No, we divide Threshold.
    // Higher sensitivity -> Lower Threshold -> Triggers faster.

    const thresholdX = BASE_THRESHOLD_X / sensitivity;
    const thresholdY = BASE_THRESHOLD_Y / sensitivity;

    const calcOpacity = (val: number, limit: number, isXAxis: boolean) => {
      const absVal = Math.abs(val);
      if (absVal < limit) return 0;

      // Target: 25 degrees (approx 0.42 G) should be Full Opacity (1.0)
      // Limit (threshold) is 0.15.
      // (0.42 - 0.15) * M = 1.0 => 0.27 * M = 1.0 => M = ~3.7

      // For Y axis, we want a smoother ramp.
      const multiplier = isXAxis ? 3.8 : 2.0;

      return Math.min(1, (absVal - limit) * multiplier);
    };

    const state: PrivacyState = {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    };

    // Unified Privacy Logic:
    // If any tilt is detected (Left, Right, Top, or Bottom), we block everything.

    // 1. Calculate opacity
    // X-Axis (Left/Right) - STRICT (25 degree limit)
    const opacityX = calcOpacity(ax, thresholdX, true);

    // Y-Axis (Top/Bottom) - LOOSE (Allow holding tilted back)
    const opacityY = calcOpacity(ay, thresholdY, false);

    // TABLE MODE DETECTION:
    // When phone is lying FLAT on table, Z is close to -1 (face up) or +1 (face down)
    // In this case, we should NOT block the screen - user is not in public viewing mode
    const absZ = Math.abs(az);
    const isTableMode = absZ > 0.85; // ~30 degrees from horizontal = lying flat

    if (isTableMode) {
      // Phone is on table, no privacy needed
      return state; // All zeros
    }

    // Z-Axis (Downward/Forward Tilt) - for when someone is looking over shoulder
    // When phone is held upright (screen facing user), Z is close to 0
    // When phone tilts forward/down (face-down toward ground), Z becomes POSITIVE
    // At 30 degrees face-down, Z ~ 0.5 (sin 30 = 0.5)
    // Trigger at 0.5 for protection from above
    const DOWNWARD_TILT_THRESHOLD = 0.5; // ~30 degrees
    const opacityZ = az > DOWNWARD_TILT_THRESHOLD ? Math.min(1, (az - DOWNWARD_TILT_THRESHOLD) * 4.0) : 0;

    // 2. Take the maximum opacity (any axis triggers full protection)
    const overallOpacity = Math.max(opacityX, opacityY, opacityZ);

    // 3. Apply to everything
    state.left = overallOpacity;
    state.right = overallOpacity;
    state.top = overallOpacity;
    state.bottom = overallOpacity;

    // "Direct view clear": If ax/ay/az are in safe zone, opacities are 0.

    return state;
  }

  public applyPrivacyFilter(state: PrivacyState) {
    this.emit('privacyChange', state);
  }
}

export default PrivacyFilter.getInstance();
