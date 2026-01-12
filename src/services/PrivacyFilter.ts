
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
// Reduced from 0.20 to start protection sooner for X
const BASE_THRESHOLD_X = 0.25; // ~15 degrees (Balanced for demo)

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
    // If we are in "Full" Mode, we take the max of all inputs and apply to all sides.
    // If we are in "Directional" Mode, we respect individual axes.
    // However, the PrivacyFilter class just returns raw data. The UI decides how to use it.
    // BUT! The current logic forces all outputs to be the same:
    // state.left = overallOpacity; ...

    // We need to return the raw directional components so the Overlay can decide.

    // Calculate raw opacities per side
    // X-Axis: 
    // If ax > 0 (tilted left), right side of screen becomes visible -> block RIGHT curtain?
    // Wait. If I tilt phone LEFT (left side goes down), looking from front:
    // My right eye sees screen. Someone on my RIGHT sees screen?
    // Actually, simple logic:
    // ax > 0: Tilted Left. Block RIGHT side from view?
    // No, if I tilt left, I am angling the screen towards the right. So I should block the RIGHT side.

    // Dynamic Slope Calculation
    // Base Slope = 6.0 (Sharper than before)
    // Sensitivity Multiplier: If sens=2.0 (Max), Slope = 12.0
    const slope = 6.0 * (sensitivity > 0.5 ? sensitivity : 0.5);

    const rightOpacity = ax > thresholdX ? Math.min(1, (ax - thresholdX) * slope) : 0;
    const leftOpacity = ax < -thresholdX ? Math.min(1, (-ax - thresholdX) * slope) : 0;

    // Y-Axis
    const bottomOpacity = ay > thresholdY ? Math.min(1, (ay - thresholdY) * slope) : 0;
    const topOpacity = ay < -thresholdY ? Math.min(1, (-ay - thresholdY) * slope) : 0;

    state.left = leftOpacity;
    state.right = rightOpacity;
    state.top = topOpacity;
    state.bottom = bottomOpacity;

    // Z-Axis (Downward Tilt)
    // Also scale this
    const DOWNWARD_TILT_THRESHOLD = 0.5;
    const opacityZ = az > DOWNWARD_TILT_THRESHOLD ? Math.min(1, (az - DOWNWARD_TILT_THRESHOLD) * slope) : 0;

    // Mix in Z-axis protection to all sides slightly
    if (opacityZ > 0) {
      state.left = Math.max(state.left, opacityZ);
      state.right = Math.max(state.right, opacityZ);
      state.top = Math.max(state.top, opacityZ);
      state.bottom = Math.max(state.bottom, opacityZ);
    }

    // "Direct view clear": If ax/ay/az are in safe zone, opacities are 0.

    return state;
  }

  public applyPrivacyFilter(state: PrivacyState) {
    if (state.left > 0 || state.right > 0) {
      // console.log('[PrivacyFilter] Emitting State:', state); 
    }
    this.emit('privacyChange', state);
  }
}

export default PrivacyFilter.getInstance();
