
import { Camera, FaceDetectionResult } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import ViewShieldEngine from '../services/ViewShieldEngine';

interface FaceTrackerProps {
    enabled: boolean;
    onFaceDetected?: (hasFace: boolean) => void;
}

export const FaceTracker: React.FC<FaceTrackerProps> = ({ enabled, onFaceDetected }) => {
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [facesDetected, setFacesDetected] = useState(false);

    useEffect(() => {
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();
    }, []);

    const handleFacesDetected = ({ faces }: FaceDetectionResult) => {
        const hasFace = faces.length > 0;
        if (hasFace !== facesDetected) {
            setFacesDetected(hasFace);
            // Update Engine
            // Invert logic: If face detected -> User is present (Safe?) OR
            // If "Face Scan Protection" usually means "Only allow if I am looking"?
            // ViewShieldEngine logic: if (!hasFace) -> PROTECT.
            // So setFaceDetected(true) means "User is here, allow viewing".
            ViewShieldEngine.getInstance().setFaceDetected(hasFace);
            // Call prop if provided
            if (onFaceDetected) {
                onFaceDetected(hasFace);
            }
        }
    };

    if (hasPermission === null || hasPermission === false || !enabled) {
        // If disabled, tell engine we "have face" so it doesn't block?
        // Or do we leave it as is? 
        // If disabled, Engine strategies that rely on face will check faceTrackingEnabled.
        // If faceTrackingEnabled is true, but component disabled, we might lock out.
        // But component is controlled by enabled.
        return null;
    }

    return (
        <View style={styles.container}>
            <Camera
                style={styles.camera}
                type={CameraType.front}
                onFacesDetected={handleFacesDetected}
                faceDetectorSettings={{
                    mode: FaceDetector.FaceDetectorMode.fast,
                    detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
                    runClassifications: FaceDetector.FaceDetectorClassifications.none,
                    minDetectionInterval: 500, // Check every 500ms
                    tracking: true,
                }}
                ratio="4:3"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        // Hidden 1x1 pixel
        width: 1,
        height: 1,
        overflow: 'hidden',
        position: 'absolute',
        top: -10,
        left: 0,
        opacity: 0, // Ideally 0 opacity might stop rendering in some RN versions
    },
    camera: {
        width: 100,
        height: 100,
    }
});
