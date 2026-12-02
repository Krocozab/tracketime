import { useState, useEffect, useCallback } from 'react';
import { storage, AppSettings, defaultSettings } from '@/utils/storage';
import { notifications } from '@/utils/notifications';

export function useSettings() {
  const [settings, setSettingsState] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const loaded = await storage.getSettings();
      if (mounted) {
        setSettingsState(loaded);
        setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const updateSettings = useCallback(async (newSettings: Partial<AppSettings>) => {
    await storage.saveSettings(newSettings);
    const updated = await storage.getSettings();
    setSettingsState(updated);

    // Handle notifications setting change
    if (newSettings.notificationsEnabled !== undefined) {
      if (newSettings.notificationsEnabled) {
        await notifications.registerForPushNotifications();
        await notifications.scheduleDailyReminder(updated.dailyReminderTime);
      } else {
        await notifications.cancelAllNotifications();
      }
    }

    // Handle daily reminder time change
    if (newSettings.dailyReminderTime !== undefined && updated.notificationsEnabled) {
      await notifications.scheduleDailyReminder(newSettings.dailyReminderTime);
    }
  }, []);

  return {
    settings,
    loading,
    updateSettings,
  };
}