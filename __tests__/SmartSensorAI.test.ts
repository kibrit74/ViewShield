import { ILocationProvider } from '../src/services/LocationProvider';
import { SmartSensorAI } from '../src/services/ai/SmartSensorAI';

// Mock Location Provider
class MockLocationProvider implements ILocationProvider {
    requestForegroundPermissionsAsync = jest.fn().mockResolvedValue({ status: 'granted' });
    getCurrentPositionAsync = jest.fn().mockResolvedValue({ coords: { speed: 0 } });
    watchPositionAsync = jest.fn();
}

describe('SmartSensorAI', () => {
    let ai: SmartSensorAI;
    let mockLocationProvider: MockLocationProvider;

    beforeEach(() => {
        mockLocationProvider = new MockLocationProvider();
        ai = new SmartSensorAI(mockLocationProvider);
    });

    it('should initialize with specific provider', () => {
        expect(ai).toBeDefined();
    });

    it('should detect TABLE context on low variance', () => {
        // Feed sample data with low variance, flat on table (Z=-1)
        const flatData = { x: 0, y: 0, z: -1.0, timestamp: 0 };

        // Fill buffer
        for (let i = 0; i < 70; i++) {
            ai.addSample(flatData);
        }

        // After buffer fills, it should detect TABLE
        // Note: Variance check requires previous samples. 
        // With identical samples, variance is 0.
        // Logic: if variance < 0.005 && abs(z) > 0.95 -> TABLE

        expect(ai.addSample(flatData)).toBe('TABLE');
    });

    it('should detect SNATCH on high g-force', () => {
        // Sudden high acceleration
        const snatchData = { x: 0, y: 0, z: 3.0, timestamp: 0 }; // 3G
        expect(ai.addSample(snatchData)).toBe('SNATCH'); // Immediate return
    });

    it('should detect POCKET on upside down', () => {
        const pocketData = { x: 0, y: -0.95, z: 0, timestamp: 0 };
        expect(ai.addSample(pocketData)).toBe('POCKET'); // Immediate return
    });
});
