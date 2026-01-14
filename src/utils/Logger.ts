/**
 * ViewShield Logger - Merkezi loglama sistemi
 * Tüm loglar [ViewShield] prefix'i ile logcat'te kolayca filtrelenebilir
 */

const TAG = '[ViewShield]';

type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

interface LogEntry {
    timestamp: string;
    level: LogLevel;
    module: string;
    message: string;
    data?: any;
}

// Son 100 log kaydını tut (debug için)
const logHistory: LogEntry[] = [];
const MAX_LOG_HISTORY = 100;

const formatTimestamp = () => {
    const now = new Date();
    return now.toISOString().substring(11, 23); // HH:MM:SS.mmm
};

const addToHistory = (entry: LogEntry) => {
    logHistory.push(entry);
    if (logHistory.length > MAX_LOG_HISTORY) {
        logHistory.shift();
    }
};

export const Logger = {
    // Ana modül logları
    engine: {
        start: () => console.log(`${TAG} 🚀 Engine STARTED`),
        stop: () => console.log(`${TAG} 🛑 Engine STOPPED`),
        state: (state: any) => console.log(`${TAG} 📊 State:`, JSON.stringify(state, null, 2)),
    },

    // Sensör logları
    sensor: {
        shake: (magnitude: number) => console.log(`${TAG} 📳 Shake detected! Magnitude: ${magnitude.toFixed(2)}`),
        accel: (x: number, y: number, z: number) => console.log(`${TAG} 📐 Accel: x=${x.toFixed(2)} y=${y.toFixed(2)} z=${z.toFixed(2)}`),
        angle: (angle: number) => console.log(`${TAG} 📐 Tilt Angle: ${angle}°`),
    },

    // Overlay logları
    overlay: {
        show: (opacity: number, pattern: string) => console.log(`${TAG} 🎭 Overlay SHOW - opacity=${opacity.toFixed(2)}, pattern=${pattern}`),
        hide: () => console.log(`${TAG} 🎭 Overlay HIDE`),
        update: (opacity: number, pattern: string, color: string) => console.log(`${TAG} 🎭 Overlay UPDATE - opacity=${opacity.toFixed(2)}, pattern=${pattern}, color=${color}`),
        patternChange: (pattern: string) => console.log(`${TAG} 🎨 Pattern changed to: ${pattern}`),
        colorChange: (color: string) => console.log(`${TAG} 🎨 Color changed to: ${color}`),
    },

    // WiFi logları
    wifi: {
        safeZone: (isConnected: boolean) => console.log(`${TAG} 📶 WiFi Safe Zone: ${isConnected ? 'ACTIVE' : 'INACTIVE'}`),
        check: () => console.log(`${TAG} 📶 Checking WiFi status...`),
    },

    // AI logları
    ai: {
        context: (context: string) => console.log(`${TAG} 🧠 AI Context: ${context}`),
        learning: (progress: number) => console.log(`${TAG} 🧠 AI Learning: ${progress}%`),
        suggestion: (density: number) => console.log(`${TAG} 🧠 AI Suggested Density: ${density.toFixed(2)}`),
    },

    // Koruma logları
    protection: {
        mode: (mode: string) => console.log(`${TAG} 🛡️ Protection Mode: ${mode}`),
        dnd: (enabled: boolean, minutes?: number) => console.log(`${TAG} 🔕 DND: ${enabled ? `ENABLED (${minutes}min)` : 'DISABLED'}`),
        panic: () => console.log(`${TAG} 🚨 PANIC MODE ACTIVATED!`),
        face: (detected: boolean) => console.log(`${TAG} 👤 Face detected: ${detected}`),
        app: (packageName: string, isProtected: boolean) => console.log(`${TAG} 📱 App: ${packageName} - Protected: ${isProtected}`),
    },

    // Genel loglar
    debug: (module: string, message: string, data?: any) => {
        const entry: LogEntry = { timestamp: formatTimestamp(), level: 'DEBUG', module, message, data };
        addToHistory(entry);
        console.log(`${TAG} [${module}] ${message}`, data ? JSON.stringify(data) : '');
    },

    info: (module: string, message: string, data?: any) => {
        const entry: LogEntry = { timestamp: formatTimestamp(), level: 'INFO', module, message, data };
        addToHistory(entry);
        console.log(`${TAG} ℹ️ [${module}] ${message}`, data ? JSON.stringify(data) : '');
    },

    warn: (module: string, message: string, data?: any) => {
        const entry: LogEntry = { timestamp: formatTimestamp(), level: 'WARN', module, message, data };
        addToHistory(entry);
        console.warn(`${TAG} ⚠️ [${module}] ${message}`, data ? JSON.stringify(data) : '');
    },

    error: (module: string, message: string, error?: any) => {
        const entry: LogEntry = { timestamp: formatTimestamp(), level: 'ERROR', module, message, data: error };
        addToHistory(entry);
        console.error(`${TAG} ❌ [${module}] ${message}`, error);
    },

    // Log geçmişini al (debug ekranı için)
    getHistory: () => [...logHistory],
    clearHistory: () => { logHistory.length = 0; },
};

export default Logger;
