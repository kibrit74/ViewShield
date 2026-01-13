import * as Location from 'expo-location';

export interface ILocationProvider {
    requestForegroundPermissionsAsync(): Promise<Location.PermissionResponse>;
    watchPositionAsync(
        options: Location.LocationOptions,
        callback: Location.LocationCallback
    ): Promise<Location.LocationSubscription>;
}

export class ExpoLocationProvider implements ILocationProvider {
    async requestForegroundPermissionsAsync() {
        return Location.requestForegroundPermissionsAsync();
    }

    async watchPositionAsync(options: Location.LocationOptions, callback: Location.LocationCallback) {
        return Location.watchPositionAsync(options, callback);
    }
}
