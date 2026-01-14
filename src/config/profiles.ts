/**\r
 * Protection Profiles - Predefined and custom protection settings\r
 */\r
\r
import { PatternType, ProtectionMode, ProtectionStrategy } from '../types'; \r
\r
export interface ProtectionProfile {
\r
    id: string; \r
    name: string;             // Display name\r
    nameKey: string;          // Localization key\r
    icon: string;             // Emoji icon\r
    sensitivity: number;      // 0.0 - 1.0\r
    pattern: PatternType;     // 'lines', 'dots', 'gradient', 'black'\r
    patternColor: string;     // Hex color\r
    protectionMode: ProtectionMode; // 'full', 'directional'\r
    protectionStrategy: ProtectionStrategy; // 'hybrid', 'gyro_only', 'face_only'\r
    isCustom: boolean;        // User-defined profile?\r
    isActive?: boolean;       // Currently selected?\r
}\r
\r
// Varsayılan Profiller\r
export const DEFAULT_PROFILES: ProtectionProfile[] = [\r
  {
    \r
    id: 'metro', \r
    name: 'Metro / Toplu Taşıma', \r
    nameKey: 'profileMetro', \r
    icon: '🚇', \r
    sensitivity: 0.9,       // Yüksek hassasiyet\r
        pattern: 'lines', \r
    patternColor: '#000000', \r
    protectionMode: 'full', \r
    protectionStrategy: 'gyro_only', \r
    isCustom: false\r
    }, \r
  {
    \r
    id: 'office', \r
    name: 'Ofis', \r
    nameKey: 'profileOffice', \r
    icon: '🏢', \r
    sensitivity: 0.5,       // Orta hassasiyet\r
        pattern: 'gradient', \r
    patternColor: '#333333', \r
    protectionMode: 'directional', \r
    protectionStrategy: 'hybrid', \r
    isCustom: false\r
    }, \r
  {
    \r
    id: 'home', \r
    name: 'Ev', \r
    nameKey: 'profileHome', \r
    icon: '🏠', \r
    sensitivity: 0.3,       // Düşük hassasiyet\r
        pattern: 'dots', \r
    patternColor: '#555555', \r
    protectionMode: 'directional', \r
    protectionStrategy: 'face_only', \r
    isCustom: false\r
    }, \r
  {
    \r
    id: 'cafe', \r
    name: 'Kafe', \r
    nameKey: 'profileCafe', \r
    icon: '☕', \r
    sensitivity: 0.7,       // Orta-yüksek hassasiyet\r
        pattern: 'lines', \r
    patternColor: '#222222', \r
    protectionMode: 'full', \r
    protectionStrategy: 'hybrid', \r
    isCustom: false\r
    }, \r
  {
    \r
    id: 'custom', \r
    name: 'Özel', \r
    nameKey: 'profileCustom', \r
    icon: '⚙️', \r
    sensitivity: 0.5, \r
    pattern: 'lines', \r
    patternColor: '#000000', \r
    protectionMode: 'full', \r
    protectionStrategy: 'hybrid', \r
    isCustom: true\r
    }\r
]; \r
\r
export const PROFILE_STORAGE_KEY = 'viewShield_profiles'; \r
export const ACTIVE_PROFILE_KEY = 'viewShield_activeProfile'; \r
