export type ThemePreferenceValue = "SYSTEM" | "LIGHT" | "DARK";
export type NextThemeValue = "system" | "light" | "dark";

export function mapThemePreferenceToNextTheme(
  value: ThemePreferenceValue | undefined | null,
): NextThemeValue {
  return (value?.toLowerCase() as NextThemeValue | undefined) ?? "system";
}
