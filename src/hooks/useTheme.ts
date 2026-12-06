import { useApp } from '@/context/AppContext';

export type { ThemeMode, ThemeSetting, ThemeColors } from '@/context/AppContext';

export function useTheme() {
  const { colors, isDark, themeMode, themeSetting, setTheme, toggleTheme } = useApp();
  return { colors, isDark, themeMode, themeSetting, setTheme, toggleTheme };
}
