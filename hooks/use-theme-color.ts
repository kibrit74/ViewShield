import { Colors } from "@/constants/theme";
import { useTheme } from "./use-theme";

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const { theme } = useTheme();
  // Safe validation of theme key
  const safeTheme = (theme === 'light' || theme === 'dark') ? theme : 'light';
  const colorFromProps = props[safeTheme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[safeTheme][colorName];
  }
}
