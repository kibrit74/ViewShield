import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface FaceTrackerProps {
    enabled: boolean;
    onFaceDetected: (hasFace: boolean) => void;
}

const CHECK_INTERVAL = 1500; // Check every 1.5 seconds to save battery

const FaceTracker: React.FC<FaceTrackerProps> = ({ enabled, onFaceDetected }) => {
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<CameraView>(null);
    const [isChecking, setIsChecking] = useState(false);

    useEffect(() => {
        if (enabled && !permission?.granted) {
            requestPermission();
        }
    }, [enabled, permission, requestPermission]);

    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (enabled && permission?.granted) {
            interval = setInterval(async () => {
                if (cameraRef.current && !isChecking) {
                    setIsChecking(true);
                    try {
                        const photo = await cameraRef.current.takePictureAsync({
                            quality: 0.3,
                            skipProcessing: true,
                            base64: false
                        });

                        if (photo?.uri) {
                            const faces = await FaceDetector.detectFacesAsync(photo.uri, {
                                mode: FaceDetector.FaceDetectorMode.fast,
                                detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
                                runClassifications: FaceDetector.FaceDetectorClassifications.none,
                                minDetectionInterval: 100,
                                tracking: false
                            });

                            const hasFace = faces.faces.length > 0;
                            // console.log("Face detected:", hasFace);
                            onFaceDetected(hasFace);
                        }
                    } catch (e) {
                        console.warn("Face detection error:", e);
                    } finally {
                        setIsChecking(false);
                    }
                }
            }, CHECK_INTERVAL);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [enabled, permission, isChecking]);

    if (!enabled || !permission?.granted) {
        return null;
    }

    return (
        <View style={styles.hiddenCamera}>
            <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing="front"
                mute={true}
                animateShutter={false}
                zoom={0}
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
        // Move completely off-screen
        top: -2000,
        left: -2000,
        zIndex: -1,
    },
    camera: {
        // Minimal size required for active stream, but hidden by parent
        width: 10,
        height: 10,
    },
});

export default FaceTracker;
