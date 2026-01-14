/**
 * Protection Profiles - Predefined and custom protection settings
 */

import { PatternType, ProtectionMode, ProtectionStrategy } from '../types';

export interface ProtectionProfile {
  id: string;
  name: string;
  nameKey: string;
  icon: string;
  sensitivity: number;
  pattern: PatternType;
  patternColor: string;
  protectionMode: ProtectionMode;
  protectionStrategy: ProtectionStrategy;
  isCustom: boolean;
  isActive?: boolean;
}

// Default Profiles
export const DEFAULT_PROFILES: ProtectionProfile[] = [
  {
    id: 'metro',
    name: 'Metro / Transit',
    nameKey: 'profileMetro',
    icon: '🚇',
    sensitivity: 0.9,
    pattern: 'lines',
    patternColor: '#000000',
    protectionMode: 'full',
    protectionStrategy: 'gyro_only',
    isCustom: false
  },
  {
    id: 'office',
    name: 'Office',
    nameKey: 'profileOffice',
    icon: '🏢',
    sensitivity: 0.5,
    pattern: 'gradient',
    patternColor: '#333333',
    protectionMode: 'directional',
    protectionStrategy: 'hybrid',
    isCustom: false
  },
  {
    id: 'home',
    name: 'Home',
    nameKey: 'profileHome',
    icon: '🏠',
    sensitivity: 0.3,
    pattern: 'dots',
    patternColor: '#555555',
    protectionMode: 'directional',
    protectionStrategy: 'face_only',
    isCustom: false
  },
  {
    id: 'cafe',
    name: 'Cafe',
    nameKey: 'profileCafe',
    icon: '☕',
    sensitivity: 0.7,
    pattern: 'lines',
    patternColor: '#222222',
    protectionMode: 'full',
    protectionStrategy: 'hybrid',
    isCustom: false
  },
  {
    id: 'custom',
    name: 'Custom',
    nameKey: 'profileCustom',
    icon: '⚙️',
    sensitivity: 0.5,
    pattern: 'lines',
    patternColor: '#000000',
    protectionMode: 'full',
    protectionStrategy: 'hybrid',
    isCustom: true
  }
];

export const PROFILE_STORAGE_KEY = 'viewShield_profiles';
export const ACTIVE_PROFILE_KEY = 'viewShield_activeProfile';
