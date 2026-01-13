import { AccelerometerData } from '../../types';

export interface LocationData {
    coords: {
        speed: number | null;
    };
}

export type GPSCallback = (location: LocationData) => void;

export interface ISensorProvider {
    // Accelerometer
    startAccelerometer(updateInterval: number, callback: (data: AccelerometerData) => void): void;
    stopAccelerometer(): void;

    // GPS
    requestGPSPermissions(): Promise<boolean>;
    startGPS(callback: GPSCallback): Promise<void>; // Should handle its own interval internally or via config
    stopGPS(): void;
}
