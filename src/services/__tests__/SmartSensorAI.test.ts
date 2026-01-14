
import { AccelerometerData } from '../../types';
import SmartSensorAI from '../ai/SmartSensorAI';

// Mock dependencies
jest.mock('expo-location', () => ({
    requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
    watchPositionAsync: jest.fn(),
    Accuracy: { Balanced: 3 }
}));

jest.mock('fft.js', () => {
    return jest.fn().mockImplementation(() => ({
        createComplexArray: jest.fn(() => new Array(128).fill(0)),
        realTransform: jest.fn(),
        completeSpectrum: jest.fn()
    }));
});

describe('SmartSensorAI', () => {
    const ai = SmartSensorAI;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    const mockAccel = (x: number, y: number, z: number): AccelerometerData => ({ x, y, z });

    it('detects TABLE mode (Low Variance, Flat)', () => {
        // Need to fill buffer first (64 samples)
        let context;
        for (let i = 0; i < 70; i++) {
            context = ai.addSample(mockAccel(0.01, 0.01, 0.98));
        }
        expect(context).toBe('TABLE');
    });

    it('detects POCKET mode (Upside down)', () => {
        // Force transition
        let context;
        for (let i = 0; i < 10; i++) {
            context = ai.addSample(mockAccel(0, -0.95, 0));
        }
        expect(context).toBe('POCKET');
    });

    it('detects SNATCH mode (High G)', () => {
        let context;
        for (let i = 0; i < 10; i++) {
            context = ai.addSample(mockAccel(2.0, 2.0, 0));
        }
        expect(context).toBe('SNATCH');
    });
});
