
const BASE_ANGLE = 15; // degrees
const MAX_ANGLE = 45;  // degrees
const MIN_OPACITY = 0.2;

class PrivacyFilter {
  private static instance: PrivacyFilter;

  private constructor() {}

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
    // This will be implemented later to control the overlay
  }
}

export default PrivacyFilter.getInstance();
