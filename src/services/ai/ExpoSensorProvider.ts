import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import { AccelerometerData } from '../../types';
import { GPSCallback, ISensorProvider } from './interfaces';

export class ExpoSensorProvider implements ISensorProvider {
    private accelSubscription: { remove: () => void } | null = null;
    private locationSubscription: Location.LocationSubscription | null = null;

    // Accelerometer Implementation
    public startAccelerometer(updateInterval: number, callback: (data: AccelerometerData) => void): void {
        if (this.accelSubscription) return;

        Accelerometer.setUpdateInterval(updateInterval);
        this.accelSubscription = Accelerometer.addListener(callback);
    }

    public stopAccelerometer(): void {
        if (this.accelSubscription) {
            this.accelSubscription.remove();
            this.accelSubscription = null;
        }
    }

    // GPS Implementation
    public async requestGPSPermissions(): Promise<boolean> {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            return status === 'granted';
        } catch (e) {
            console.warn('[ExpoSensorProvider] Permission Request Failed:', e);
            return false;
        }
    }

    public async startGPS(callback: GPSCallback): Promise<void> {
        if (this.locationSubscription) return;

        try {
            this.locationSubscription = await Location.watchPositionAsync(
                { accuracy: Location.Accuracy.Balanced, timeInterval: 5000 },
                (loc) => {
                    callback(loc);
                }
            );
        } catch (e) {
            console.warn('[ExpoSensorProvider] Failed to start GPS:', e);
        }
    }

    public stopGPS(): void {
        if (this.locationSubscription) {
            this.locationSubscription.remove();
            this.locationSubscription = null;
        }
    }
}
