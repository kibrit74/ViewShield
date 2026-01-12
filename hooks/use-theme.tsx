import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
    theme: 'light' | 'dark';
    themeMode: ThemeMode;
    setThemeMode: (mode: ThemeMode) => void;
    colors: typeof lightColors;
}

const lightColors = {
    background: '#FFFFFF',
    card: '#F5F5F5',
    text: '#000000',
    textSecondary: '#666666',
    primary: '#007AFF',
    success: '#4ADE80',
    warning: '#FFB800',
    danger: '#FF3B30',
    border: '#E0E0E0',
    tint: '#007AFF',
};

const darkColors = {
    background: '#1A1A2E',
    card: '#16213E',
    text: '#FFFFFF',
    textSecondary: '#A0A0A0',
    primary: '#4ADE80',
    success: '#4ADE80',
    warning: '#FFB800',
    danger: '#FF6B6B',
    border: '#2D3748',
    tint: '#4ADE80',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const systemColorScheme = useColorScheme();
    const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

    useEffect(() => {
        const loadTheme = async () => {
            const saved = await AsyncStorage.getItem('viewShield_themeMode');
            if (saved) {
                setThemeModeState(saved as ThemeMode);
            }
        };
        loadTheme();
    }, []);

    const setThemeMode = async (mode: ThemeMode) => {
        setThemeModeState(mode);
        await AsyncStorage.setItem('viewShield_themeMode', mode);
    };

    const theme: 'light' | 'dark' =
        themeMode === 'system'
            ? (systemColorScheme === 'dark' ? 'dark' : 'light')
            : themeMode;

    const colors = theme === 'dark' ? darkColors : lightColors;

    return (
        <ThemeContext.Provider value={{ theme, themeMode, setThemeMode, colors }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        // Fallback to avoid crash
        return {
            theme: 'dark',
            themeMode: 'dark',
            setThemeMode: () => { },
            colors: darkColors
        };
    }
    return context;
};

export { darkColors, lightColors };

