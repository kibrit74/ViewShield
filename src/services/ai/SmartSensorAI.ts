import { AccelerometerData } from '../../types';
// @ts-ignore
import FFT from 'fft.js';
import { ExpoLocationProvider, ILocationProvider } from '../LocationProvider';

/**
 * SmartSensorAI - Advanced Context Detection (Phase 1: FFT + GPS)
 * ...
 */

export type UserContext = 'TABLE' | 'HOLDING' | 'WALKING' | 'TRANSPORT' | 'BED' | 'SNATCH' | 'POCKET' | 'UNKNOWN';

export class SmartSensorAI {
    private static instance: SmartSensorAI;
    private locationProvider: ILocationProvider;

    // Buffers for time-series analysis
    private accelBuffer: AccelerometerData[] = [];
    private readonly BUFFER_SIZE = 64; // Increased for FFT (Power of 2)

    // ... (Fields kept same) ...
    // --- GRIP ANALYSIS (Muscle Memory) ---
    private baselineTilt = { x: 0, y: 0 };
    private readonly LEARNING_RATE = 0.005;

    // --- AUTO-DENSITY ---
    private density: number = 1.0;

    // --- GPS & FFT STATE ---
    private gpsSpeed: number = 0; // km/h
    private lastGpsUpdate: number = 0;
    private locationSubscription: { remove: () => void } | null = null;
    private fftAnalyzer: any; // FFT instance

    // --- BATTERY OPTIMIZATION ---
    private lastMotionTime: number = Date.now();
    private readonly STATIONARY_TIMEOUT = 5 * 60 * 1000; // 5 minutes
    private isGpsPaused = false;

    // --- HYSTERESIS ---
    private confirmedContext: UserContext = 'UNKNOWN';
    private candidateContext: UserContext = 'UNKNOWN';
    private contextConfidence = 0;
    private readonly CONFIDENCE_THRESHOLD = 3;

    constructor(locationProvider?: ILocationProvider) {
        this.fftAnalyzer = new FFT(this.BUFFER_SIZE);
        this.locationProvider = locationProvider || new ExpoLocationProvider();
    }

    public static getInstance(): SmartSensorAI {
        if (!SmartSensorAI.instance) {
            SmartSensorAI.instance = new SmartSensorAI();
        }
        return SmartSensorAI.instance;
    }

    public async startAI() {
        this.lastMotionTime = Date.now(); // Reset on start
        await this.startGPS();
    }

    private async startGPS() {
        if (this.locationSubscription) return; // Already running

        try {
            const { status } = await this.locationProvider.requestForegroundPermissionsAsync();
            if (status === 'granted') {
                console.log('[SmartSensorAI] Starting GPS...');
                // ...
                this.locationSubscription = await this.locationProvider.watchPositionAsync(
                    { accuracy: 4, timeInterval: 5000 }, // using 4 for Balanced if importing Location types is hard, but we imported types in provider. 
                    // Wait, watchPositionAsync expects Location object.
                    (loc: any) => { // Explicitly typed as any to resolve TS error
                        // speed is in m/s, convert to km/h
                        const speedKmh = (loc.coords.speed || 0) * 3.6;
                        this.updateGPS(speedKmh >= 0 ? speedKmh : 0);
                    }
                );
                this.isGpsPaused = false;
            }
        } catch (e) {
            console.log('[SmartSensorAI] GPS Start Failed:', e);
        }
    }

    public stopAI() {
        this.stopGPS();
    }

    private stopGPS() {
        if (this.locationSubscription) {
            console.log('[SmartSensorAI] Stopping GPS');
            this.locationSubscription.remove();
            this.locationSubscription = null;
        }
    }

    private updateGPS(speed: number) {
        this.gpsSpeed = speed;
        this.lastGpsUpdate = Date.now();
    }

    public addSample(data: AccelerometerData): UserContext {
        // Add to circular buffer style
        this.accelBuffer.push(data);
        if (this.accelBuffer.length > this.BUFFER_SIZE) {
            this.accelBuffer.shift();
        }

        // --- BATTERY OPTIMIZATION CHECK ---
        const variance = this.calculateVariance();
        if (variance > 0.02) {
            // Significant User Motion
            this.lastMotionTime = Date.now();
            if (this.isGpsPaused) {
                console.log('[SmartSensorAI] Motion Detected - Resuming GPS');
                this.startGPS();
            }
        } else {
            // Stationary Check
            if (!this.isGpsPaused && this.locationSubscription && (Date.now() - this.lastMotionTime > this.STATIONARY_TIMEOUT)) {
                console.log('[SmartSensorAI] Stationary Timeout (5 min) - Pausing GPS');
                this.stopGPS();
                this.isGpsPaused = true;
            }
        }


        // Only run expensive analysis when buffer is full
        if (this.accelBuffer.length < this.BUFFER_SIZE) {
            return this.confirmedContext;
        }

        const currentContext = this.runAdvancedAnalysis(data); // Detect CURRENT instant state

        // Hysteresis Logic to prevent flickering
        if (currentContext === this.candidateContext) {
            this.contextConfidence++;
        } else {
            this.candidateContext = currentContext;
            this.contextConfidence = 0;
        }

        if (this.contextConfidence >= this.CONFIDENCE_THRESHOLD) {
            this.confirmedContext = this.candidateContext;
        }

        // Apply Grip Learning if stable Holding
        if (this.confirmedContext === 'HOLDING') {
            this.learnGrip(data);
        }

        // Auto Density Calculation
        this.updateDensity(variance);

        return this.confirmedContext;
    }

    // --- PHASE 1: FFT + GPS ANALYSIS ---
    private runAdvancedAnalysis(currentData: AccelerometerData): UserContext {
        // 1. Safety / Critical Events (Highest Priority)
        const magnitude = Math.sqrt(currentData.x ** 2 + currentData.y ** 2 + currentData.z ** 2);

        // SNATCH: Sudden high g-force > 2.5G
        if (magnitude > 2.5) return 'SNATCH';

        // POCKET: Upside down (Y < -0.85 approx)
        if (currentData.y < -0.9) return 'POCKET';


        // 2. Variance & FFT Calculation
        const variance = this.calculateVariance();

        // TABLE: Extremely low variance + Z-axis dominant (Flat)
        if (variance < 0.005) {
            if (Math.abs(currentData.z) > 0.95) return 'TABLE';
            if (Math.abs(currentData.x) > 0.8) return 'BED'; // Side lying
            return 'HOLDING'; // Still but tilted
        }

        // 3. Advanced Motion Classification (FFT + GPS)
        const { dominantFreq, power } = this.analyzeFrequency();
        const gpsIsValid = (Date.now() - this.lastGpsUpdate) < 15000; // GPS valid for 15s

        // GPS LOGIC
        if (gpsIsValid) {
            if (this.gpsSpeed > 6.0) return 'TRANSPORT'; // > 6 km/h -> Transport

            // Walking check via GPS + Freq
            if (this.gpsSpeed > 1.5 && this.gpsSpeed <= 6.0) {
                if (dominantFreq >= 1.0 && dominantFreq <= 3.5) return 'WALKING';
                // If speed says walking but frequency is chaotic, mostly trusted GPS
                return 'WALKING';
            }
            // If GPS says 0 speed but we have high variance -> Hand Fidgeting or Treadmill?
        }

        // FFT LOGIC (When GPS unavailable or static)
        if (variance > 0.08) {
            // Walking is typically 1.5 - 2.5 Hz with strong power
            if (dominantFreq >= 1.0 && dominantFreq <= 3.0 && power > 0.3) {
                return 'WALKING';
            }

            // High freq vibration (Car engine, Bus) -> Transport
            if (dominantFreq > 4.0 || (power < 0.3 && variance > 0.05)) {
                return 'TRANSPORT';
            }
        }

        return 'HOLDING';
    }

    private analyzeFrequency(): { dominantFreq: number, power: number } {
        // Use Y-axis (vertical in portrait) for step detection
        const yData = this.accelBuffer.map(d => d.y);

        // Padding if needed (though buffer is fixed 64)
        while (yData.length < this.BUFFER_SIZE) yData.push(0);

        const out = this.fftAnalyzer.createComplexArray();
        this.fftAnalyzer.realTransform(out, yData);
        // this.fftAnalyzer.completeSpectrum(out); // Not needed for realTransform usually? Check lib.

        // Calculate Power Spectrum using first N/2 bins
        let maxPower = 0;
        let dominantBin = 0;

        for (let i = 1; i < this.BUFFER_SIZE / 2; i++) {
            const r = out[2 * i];
            const i_val = out[2 * i + 1];
            const p = Math.sqrt(r * r + i_val * i_val);
            if (p > maxPower) {
                maxPower = p;
                dominantBin = i;
            }
        }

        const samplingRate = 60; // Approx
        const dominantFreq = dominantBin * (samplingRate / this.BUFFER_SIZE);

        return { dominantFreq, power: maxPower };
    }

    private calculateVariance(): number {
        if (this.accelBuffer.length === 0) return 0;
        const magnitudes = this.accelBuffer.map(d => Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z));
        const mean = magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;
        return magnitudes.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / magnitudes.length;
    }

    // ... Grip Learning ...
    private learnGrip(data: AccelerometerData) {
        // Simple exponential moving average to learn "Neutral" position
        this.baselineTilt.x += (data.x - this.baselineTilt.x) * this.LEARNING_RATE;
        this.baselineTilt.y += (data.y - this.baselineTilt.y) * this.LEARNING_RATE;
    }

    public getBaselineOffset() {
        return this.baselineTilt;
    }

    public getSuggestedDensity() {
        return this.density;
    }

    public getPrivacyDensity(): number {
        return this.density;
    }

    // Auto-Density: Adjust opacity based on variance (More movement = higher opacity needed)
    private updateDensity(variance: number) {
        // Target: 0.0 variance -> 0.8 density
        //         0.2 variance -> 1.0 density
        const target = Math.min(1.0, 0.8 + (variance * 2));
        this.density += (target - this.density) * 0.1; // Smooth transition
    }
}

export default SmartSensorAI.getInstance();
