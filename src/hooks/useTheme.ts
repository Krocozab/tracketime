import { useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import { storage, AppSettings, defaultSettings } from '@/utils/storage';
import { Colors } from '@/constants/colors';

export type ThemeMode = 'light' | 'dark';

export function useTheme() {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const loaded = await storage.getSettings();
      if (mounted) {
        setSettings(loaded);
        if (loaded.theme === 'system') {
          setThemeMode(systemColorScheme === 'dark' ? 'dark' : 'light');
        } else {
          setThemeMode(loaded.theme);
        }
      }
    };
    load();
    return () => { mounted = false; };
  }, [systemColorScheme]);

  useEffect(() => {
    let mounted = true;
    if (settings.theme === 'system') {
      if (mounted) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setThemeMode(systemColorScheme === 'dark' ? 'dark' : 'light');
      }
    }
    return () => { mounted = false; };
  }, [systemColorScheme, settings.theme]);

  const toggleTheme = useCallback(async () => {
    const newTheme: ThemeMode = themeMode === 'light' ? 'dark' : 'light';
    await storage.saveSettings({ theme: newTheme });
    setThemeMode(newTheme);
  }, [themeMode]);

  const setTheme = useCallback(async (mode: 'light' | 'dark' | 'system') => {
    await storage.saveSettings({ theme: mode });
    if (mode === 'system') {
      setThemeMode(systemColorScheme === 'dark' ? 'dark' : 'light');
    } else {
      setThemeMode(mode);
    }
  }, [systemColorScheme]);

  const colors = themeMode === 'dark' ? Colors.dark : Colors.light;

  return {
    themeMode,
    colors,
    toggleTheme,
    setTheme,
    isDark: themeMode === 'dark',
  };
}