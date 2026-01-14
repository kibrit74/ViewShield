import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import * as FileSystem from 'expo-file-system';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

interface FaceTrackerProps {
    enabled: boolean;
    onFaceDetected: (hasFace: boolean) => void;
}

const FaceTracker: React.FC<FaceTrackerProps> = ({ enabled, onFaceDetected }) => {
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<CameraView>(null);
    const [status, setStatus] = useState<string>("Initializing...");
    const isRunning = useRef(false);
    const [isCameraReady, setIsCameraReady] = useState(false);

    // Logic States
    const errorCount = useRef(0);
    const noFaceStartTime = useRef<number | null>(null);
    const NO_FACE_GRACE_PERIOD = 2000; // 2 seconds

    // Startup log
    useEffect(() => {
        console.log(`[FaceTracker] Component mounted. Enabled: ${enabled}, Permission: ${permission?.granted}`);
        return () => {
            console.log('[FaceTracker] Component unmounted');
        };
    }, []);

    useEffect(() => {
        console.log(`[FaceTracker] State changed - Enabled: ${enabled}, Permission granted: ${permission?.granted}`);
        if (enabled && !permission?.granted) {
            console.log('[FaceTracker] Requesting camera permission...');
            requestPermission();
        }
    }, [enabled, permission, requestPermission]);

    // Camera ready handler
    const handleCameraReady = () => {
        console.log('[FaceTracker] Camera is READY');
        setIsCameraReady(true);
    };

    useEffect(() => {
        let timeoutId: any;

        const scanLoop = async () => {
            if (!cameraRef.current || !isRunning.current) {
                console.log(`[FaceTracker] scanLoop skipped - cameraRef: ${!!cameraRef.current}, isRunning: ${isRunning.current}`);
                return;
            }

            if (!isCameraReady) {
                console.log('[FaceTracker] Camera not ready yet, waiting...');
                timeoutId = setTimeout(scanLoop, 500);
                return;
            }

            let nextDelay = 800; // Default

            try {
                console.log('[FaceTracker] Taking picture...');
                const startTime = Date.now();

                // 1. Take Photo (Low Quality)
                const photo = await cameraRef.current.takePictureAsync({
                    quality: 0.1,
                    skipProcessing: true,
                    shutterSound: false
                });

                console.log(`[FaceTracker] Photo taken: ${photo?.uri ? 'SUCCESS' : 'FAILED'}`);

                if (photo?.uri) {
                    // 2. Detect Faces
                    console.log('[FaceTracker] Detecting faces...');
                    const faces = await FaceDetector.detectFacesAsync(photo.uri, {
                        mode: FaceDetector.FaceDetectorMode.fast,
                        detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
                        runClassifications: FaceDetector.FaceDetectorClassifications.none,
                        minDetectionInterval: 100,
                        tracking: false
                    });

                    console.log(`[FaceTracker] Faces detected: ${faces.faces.length}`);

                    // 3. Delete Photo (Privacy & Storage)
                    await FileSystem.deleteAsync(photo.uri, { idempotent: true });

                    const faceCount = faces.faces.length;

                    // Reset error count on successful logic run
                    errorCount.current = 0;

                    // 4. Logic Decision
                    if (faceCount === 0) {
                        // User Away? Check Grace Period
                        if (!noFaceStartTime.current) {
                            noFaceStartTime.current = Date.now();
                        }

                        const elapsed = Date.now() - noFaceStartTime.current;
                        if (elapsed > NO_FACE_GRACE_PERIOD) {
                            setStatus("⚠️ USER AWAY");
                            console.log("[FaceTracker] Status: USER AWAY (Block)");
                            onFaceDetected(false); // BLOCK
                            nextDelay = 1000; // Slow down scan when idle
                        } else {
                            setStatus(`⏱️ GRACE (${Math.round((NO_FACE_GRACE_PERIOD - elapsed) / 100)})`);
                            onFaceDetected(true); // Allow during grace
                            nextDelay = 500;
                        }

                    } else if (faceCount === 1) {
                        // Secure
                        noFaceStartTime.current = null;
                        setStatus("✅ SECURE");
                        console.log("[FaceTracker] Status: SECURE (1 Face)");
                        onFaceDetected(true);
                        nextDelay = 600; // Normal speed

                    } else {
                        // SPY DETECTED (>1)
                        noFaceStartTime.current = null;
                        setStatus(`🚨 SPY (${faceCount})`);
                        console.log(`[FaceTracker] Status: SPY DETECTED (${faceCount} Faces)`);
                        onFaceDetected(false); // BLOCK
                        nextDelay = 200; // FAST SCAN!
                    }
                }
            } catch (e) {
                console.log("[FaceTracker] Error:", e);
                errorCount.current++;

                // Fail-Safe Logic
                if (errorCount.current >= 3) {
                    // Persistent Camera Failure -> Safe Default (Allow)
                    setStatus("⚠️ CAM ERR - SAFE");
                    onFaceDetected(true);
                    nextDelay = 2000; // Slow down retries
                } else {
                    // Transient Error -> Secure Default (Block)
                    setStatus("⚠️ CAM ERR - RETRY");
                    onFaceDetected(false);
                    nextDelay = 500;
                }
            }

            // Recursive Loop
            if (isRunning.current) {
                timeoutId = setTimeout(scanLoop, nextDelay);
            }
        };

        if (enabled && permission?.granted) {
            isRunning.current = true;
            scanLoop(); // Start Loop
        } else {
            isRunning.current = false;
        }

        return () => {
            isRunning.current = false;
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [enabled, permission]);

    if (!enabled || !permission?.granted) {
        return null;
    }

    return (
        <View style={styles.hiddenCameraContainer}>
            {/* Minimal Camera - needs at least 50x50 for reliable capture */}
            <CameraView
                ref={cameraRef}
                style={styles.pixelCamera}
                facing="front"
                mute={true}
                animateShutter={false}
                zoom={0}
                onCameraReady={handleCameraReady}
            />
            {/* Debug Status Badge - Visible for Testing/Demo? 
                User requested stealth but also "Status Indicator". 
                I will keep it tiny/transparent for now or hidden. 
                Actually, let's keep it visible for now since we are debugging context.
            */}
            {/* <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{status}</Text>
            </View> */}
        </View>
    );
};

const styles = StyleSheet.create({
    hiddenCameraContainer: {
        position: 'absolute',
        width: 60,
        height: 60,
        opacity: 0.01, // Almost invisible but rendered
        // overflow: 'hidden',
        bottom: 1,
        right: 1,
        zIndex: 9999
    },
    pixelCamera: {
        width: 60,
        height: 60
    },
    statusBadge: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        backgroundColor: 'rgba(255,0,0,0.5)',
        padding: 4,
        borderRadius: 4
    },
    statusText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold'
    }
});

export default FaceTracker;
