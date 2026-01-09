import { Camera, CameraView } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface FaceTrackerProps {
    enabled: boolean;
    onFaceDetected: (hasFace: boolean) => void;
}

// Hidden camera component for face detection
const FaceTracker: React.FC<FaceTrackerProps> = ({ enabled, onFaceDetected }) => {
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const lastFaceTime = useRef<number>(Date.now());
    const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();
    }, []);

    useEffect(() => {
        if (!enabled) {
            if (checkIntervalRef.current) {
                clearInterval(checkIntervalRef.current);
            }
            return;
        }

        // Check every 2 seconds if we've seen a face recently
        checkIntervalRef.current = setInterval(() => {
            const timeSinceLastFace = Date.now() - lastFaceTime.current;
            // If no face detected in last 3 seconds, trigger protection
            const hasFace = timeSinceLastFace < 3000;
            onFaceDetected(hasFace);
        }, 2000);

        return () => {
            if (checkIntervalRef.current) {
                clearInterval(checkIntervalRef.current);
            }
        };
    }, [enabled, onFaceDetected]);

    const handleFacesDetected = ({ faces }: { faces: FaceDetector.FaceFeature[] }) => {
        if (faces.length > 0) {
            // Check if face is looking at screen (not turned away)
            const face = faces[0];
            const isLookingAtScreen =
                Math.abs(face.yawAngle || 0) < 30 && // Not turned left/right too much
                Math.abs(face.rollAngle || 0) < 30;   // Not tilted too much

            if (isLookingAtScreen) {
                lastFaceTime.current = Date.now();
            }
        }
    };

    // Don't render if no permission or not enabled
    if (!hasPermission || !enabled) {
        return null;
    }

    return (
        <View style={styles.hiddenCamera}>
            <CameraView
                style={styles.camera}
                facing="front"
                onFacesDetected={handleFacesDetected}
                faceDetectorSettings={{
                    mode: FaceDetector.FaceDetectorMode.fast,
                    detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
                    runClassifications: FaceDetector.FaceDetectorClassifications.none,
                    minDetectionInterval: 500, // Check every 500ms
                    tracking: false,
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    hiddenCamera: {
        position: 'absolute',
        width: 1,
        height: 1,
        opacity: 0,
        overflow: 'hidden',
    },
    camera: {
        width: 100,
        height: 100,
    },
});

export default FaceTracker;
