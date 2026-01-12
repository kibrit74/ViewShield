
import { AccelerometerData } from '../types';

/**
 * SmartSensorAI - Heuristic AI for Context Detection
 * Analyzes sensor patterns to detect user activity:
 * - Idle/Table: Phone is completely still
 * - Holding: Micro-tremors typical of human hand
 * - Walking: Rhythmic peaks in Y-axis acceleration
 * - Transport: Constant micro-vibrations with occasional G-force spikes
 */

export type UserContext = 'TABLE' | 'HOLDING' | 'WALKING' | 'TRANSPORT' | 'BED' | 'SNATCH' | 'POCKET' | 'UNKNOWN';

class SmartSensorAI {
    private static instance: SmartSensorAI;

    // Buffers for time-series analysis
    private accelBuffer: AccelerometerData[] = [];
    private readonly BUFFER_SIZE = 30; // Reduced for lower latency (approx 0.6-1.0 sec)

    // --- GRIP ANALYSIS (Muscle Memory) ---
    // Learns the user's natural holding tilt over time
    private baselineTilt = { x: 0, y: 0 };
    private readonly LEARNING_RATE = 0.005; // Very slow learning to adapt to habits, not temporary shifts

    // --- AUTO-DENSITY ---
    // Dynamic protection density (0.0 - 1.0) based on movement
    private density: number = 1.0;

    // --- HYSTERESIS & STABILITY ---
    // Confirmed Context = The state we are confident about
    // Current Candidate = The state we are seeing right now but waiting for confirmation
    private confirmedContext: UserContext = 'UNKNOWN';
    private candidateContext: UserContext = 'UNKNOWN';
    private contextConfidence = 0;
    private readonly CONFIDENCE_THRESHOLD = 2; // Reduced for faster reaction

    private constructor() { }

    public static getInstance(): SmartSensorAI {
        if (!SmartSensorAI.instance) {
            SmartSensorAI.instance = new SmartSensorAI();
        }
        return SmartSensorAI.instance;
    }

    public addSample(data: AccelerometerData): UserContext {
        // Add to circular buffer style
        this.accelBuffer.push(data);
        if (this.accelBuffer.length > this.BUFFER_SIZE) {
            this.accelBuffer.shift();
        }

        // Only start analyzing when we have enough data
        if (this.accelBuffer.length < 10) return 'UNKNOWN';

        const rawContext = this.analyzePattern(data); // Pass current data for orientation check
        this.updateLearning(data, this.confirmedContext);

        // Security / Safety overrides: Bypass Hysteresis for SNATCH
        if (rawContext === 'SNATCH') {
            this.confirmedContext = 'SNATCH';
            this.candidateContext = 'SNATCH';
            this.contextConfidence = this.CONFIDENCE_THRESHOLD + 1;
            return 'SNATCH';
        }

        // Hysteresis Logic to prevent flickering states
        if (rawContext === this.candidateContext) {
            this.contextConfidence++;
        } else {
            this.candidateContext = rawContext;
            this.contextConfidence = 0;
        }

        if (this.contextConfidence > this.CONFIDENCE_THRESHOLD) {
            this.confirmedContext = this.candidateContext;
        }

        return this.confirmedContext;
    }

    /**
     * Updates the AI memory about user habits
     */
    private updateLearning(data: AccelerometerData, context: UserContext) {
        // 1. Grip Analysis (Muscle Memory Learning)
        if (context === 'HOLDING') {
            // Adaptive Learning Rate: Faster initially, slower as it stabilizes (simplified to constant for now)
            this.baselineTilt.x = this.baselineTilt.x * (1 - this.LEARNING_RATE) + data.x * this.LEARNING_RATE;
            this.baselineTilt.y = this.baselineTilt.y * (1 - this.LEARNING_RATE) + data.y * this.LEARNING_RATE;
            // console.log(`[SmartSensorAI] Learning Grip: ${this.baselineTilt.x.toFixed(3)}, ${this.baselineTilt.y.toFixed(3)}`);
        }

        // 2. Auto-Density Calculation (using confirmed context for stability)
        // Map variance (0.00 - 0.20+) to Density (1.0 - 0.4)
        // 0.00 -> 1.0 (Full Density)
        // 0.20 -> 0.4 (High Transparency for Safety)

        const variance = this.calculateVariance();
        const MIN_DENSITY = 0.3;
        const MAX_VARIANCE_THRESHOLD = 0.15; // Point at which we reach min density

        // Linear Interpolation: Density = 1.0 - (variance / MAX) * (1 - MIN)
        let targetDensity = 1.0 - (Math.min(variance, MAX_VARIANCE_THRESHOLD) / MAX_VARIANCE_THRESHOLD) * (1.0 - MIN_DENSITY);

        // Safety Overrides
        if (context === 'WALKING' || context === 'TRANSPORT') {
            targetDensity = Math.min(targetDensity, 0.5); // Force transparency ensuring visibility while moving
        }

        // Smooth transition to prevent flickering opacity
        const DENSITY_SMOOTHING = 0.1; // Faster smoothing for responsiveness
        this.density = this.density + (targetDensity - this.density) * DENSITY_SMOOTHING;
    }

    public getBaselineOffset() {
        const MAX_OFFSET = 0.15;
        return {
            x: Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, this.baselineTilt.x)),
            y: Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, this.baselineTilt.y))
        };
    }

    public getSuggestedDensity(): number {
        return this.density;
    }

    private analyzePattern(currentData: AccelerometerData): UserContext {
        // 1. Calculate Variance (Energy)
        const variance = this.calculateVariance();
        const magnitude = Math.sqrt(currentData.x * currentData.x + currentData.y * currentData.y + currentData.z * currentData.z);

        // 0. SNATCH DETECTION (Immediate Danger)
        // High G-Force > 2.5g indicative of being snatched/dropped
        if (magnitude > 2.5) {
            return 'SNATCH';
        }

        // 0.5 POCKET DETECTION (Upside Down)
        // Phone is upside down (Y < -0.85)
        if (currentData.y < -0.85) {
            return 'POCKET';
        }

        // 2. TABLE MODE CHECK (STRICT)
        // Only return TABLE if verify flat within 10 degrees (~0.98 Z)
        // User complained: "50 degrees tilt is detected as Table". 
        // FIX: Remove fallback "return TABLE" just because variance is low.

        const isStrictlyFlat = Math.abs(currentData.z) > 0.96; // ~15 deg tolerance for safety, but mostly flat. 0.98 is very strict.

        if (variance < 0.005) {
            // It is STILL (Low Variance).
            if (isStrictlyFlat) {
                return 'TABLE';
            }

            // It is STILL but NOT FLAT.
            // Check orientation for Bed Mode (Side Lying)
            // Roll check: |X| > 0.8 (approx 53 degrees)
            if (Math.abs(currentData.x) > 0.8) {
                return 'BED';
            }

            // It is STILL but TILTED (e.g. Propped on stand, or steady hand reading)
            // MUST RETURN HOLDING so privacy stays active!
            return 'HOLDING';
        }

        // 3. Peak Detection for Walking (Rhythmic Motion)
        // Simple Zero-Crossing or Peak Counting on localized data could work.
        // For efficiency, we stick to high variance check + rhythmic consistency.
        // Walking typically generates variance > 0.15 consistently.
        if (variance > 0.12) {
            // In v2, we lower threshold slightly but rely on Hysteresis to confirm WALKING.
            return 'WALKING';
        }

        // Medium Energy (Transport or Active use)
        if (variance > 0.04) {
            return 'TRANSPORT';
        }

        // Low Energy but not zero (Hand Holding)
        return 'HOLDING';
    }

    private calculateVariance(): number {
        if (this.accelBuffer.length === 0) return 0;

        // Compute mean magnitude
        const magnitudes = this.accelBuffer.map(d => Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z));
        const mean = magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;

        // Compute variance
        const variance = magnitudes.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / magnitudes.length;
        return variance;
    }
}

export default SmartSensorAI.getInstance();
