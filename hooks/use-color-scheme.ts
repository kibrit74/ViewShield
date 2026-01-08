import { useColorScheme as useDeviceColorScheme, ColorSchemeName } from 'react-native';

export function useColorScheme(): NonNullable<ColorSchemeName> {
  const colorScheme = useDeviceColorScheme();
  return colorScheme ?? 'light';
}
