import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import { addDays, addMonths } from 'date-fns';
import { Colors } from '@/constants/colors';
import { createId } from '@/utils/id';
import { Task, FilterType } from '@/types/task';
import { AppSettings, defaultSettings, storage } from '@/utils/storage';
import { notifications } from '@/utils/notifications';
import { dateUtils } from '@/utils/date';

export type ThemeMode = 'light' | 'dark';
export type ThemeSetting = 'light' | 'dark' | 'system';
export type TaskDraft = Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>;
export type ThemeColors = typeof Colors.light;

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
}

interface AppContextValue {
  tasks: Task[];
  settings: AppSettings;
  loading: boolean;
  colors: ThemeColors;
  isDark: boolean;
  themeMode: ThemeMode;
  themeSetting: ThemeSetting;
  setTheme: (mode: ThemeSetting) => Promise<void>;
  toggleTheme: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  addTask: (draft: TaskDraft) => Promise<Task>;
  updateTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleCompletion: (id: string) => Promise<Task | null>;
  refreshTasks: () => Promise<void>;
  clearAllData: () => Promise<void>;
  getFilteredTasks: (filter: FilterType) => Task[];
  getFilterCounts: () => Record<FilterType, number>;
  getStats: () => TaskStats;
}

const AppContext = createContext<AppContextValue | null>(null);

function nextOccurrenceDate(task: Task): Date {
  const scheduled = new Date(task.scheduledFor);
  const todayStart = dateUtils.getStartOfDay(new Date());
  const base = scheduled < todayStart ? new Date() : scheduled;

  let next: Date;
  if (task.repeat === 'weekly') {
    next = addDays(base, 7);
  } else if (task.repeat === 'monthly') {
    next = addMonths(base, 1);
  } else {
    next = addDays(base, 1);
  }

  if (task.reminderTime) {
    next = dateUtils.combineDateAndTime(next, task.reminderTime);
  }
  return next;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const [loadedTasks, loadedSettings] = await Promise.all([
        storage.getTasks(),
        storage.getSettings(),
      ]);
      if (!mounted) return;
      setTasks(loadedTasks);
      setSettings(loadedSettings);
      setLoading(false);
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const themeSetting = settings.theme;
  const isDark = themeSetting === 'system' ? systemScheme === 'dark' : themeSetting === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    await storage.saveSettings(patch);
    setSettings(prev => ({ ...prev, ...patch }));

    try {
      if (patch.notificationsEnabled === true) {
        const granted = await notifications.ensurePermissions();
        if (granted) {
          await notifications.scheduleDailyReminder(patch.dailyReminderTime ?? (await storage.getSettings()).dailyReminderTime);
          await notifications.rescheduleAllTasks();
        }
      } else if (patch.notificationsEnabled === false) {
        await notifications.cancelAllNotifications();
      } else if (patch.dailyReminderTime !== undefined) {
        const current = await storage.getSettings();
        if (current.notificationsEnabled) {
          await notifications.scheduleDailyReminder(patch.dailyReminderTime);
        }
      }
    } catch (error) {
      console.warn('Notification update failed:', error);
    }
  }, []);

  const setTheme = useCallback(async (mode: ThemeSetting) => {
    await storage.saveSettings({ theme: mode });
    setSettings(prev => ({ ...prev, theme: mode }));
  }, []);

  const toggleTheme = useCallback(async () => {
    await setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  const addTask = useCallback(async (draft: TaskDraft) => {
    const task: Task = {
      ...draft,
      id: createId(),
      createdAt: new Date().toISOString(),
      completed: false,
    };

    await storage.addTask(task);

    try {
      const notificationId = await notifications.scheduleTaskNotification(task);
      if (notificationId) {
        task.notificationId = notificationId;
        await storage.updateTask(task);
      }
    } catch (error) {
      console.warn('Could not schedule notification:', error);
    }

    setTasks(prev => [...prev, task]);
    return task;
  }, []);

  const updateTask = useCallback(async (updated: Task) => {
    if (updated.notificationId) {
      await notifications.cancelNotification(updated.notificationId);
    }
    const next: Task = { ...updated, notificationId: undefined };

    try {
      const notificationId = await notifications.scheduleTaskNotification(next);
      if (notificationId) {
        next.notificationId = notificationId;
      }
    } catch (error) {
      console.warn('Could not schedule notification:', error);
    }

    await storage.updateTask(next);
    setTasks(prev => prev.map(t => (t.id === next.id ? next : t)));
  }, []);

  const deleteTask = useCallback(
    async (id: string) => {
      const task = tasks.find(t => t.id === id);
      if (task?.notificationId) {
        await notifications.cancelNotification(task.notificationId);
      }
      await storage.deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    },
    [tasks]
  );

  const toggleCompletion = useCallback(
    async (id: string) => {
      const current = tasks.find(t => t.id === id);
      if (!current) return null;

      const updated: Task = {
        ...current,
        completed: !current.completed,
        completedAt: !current.completed ? new Date().toISOString() : undefined,
        notificationId: undefined,
      };

      if (current.notificationId) {
        await notifications.cancelNotification(current.notificationId);
      }

      let created: Task | null = null;

      if (updated.completed && updated.repeat && updated.repeat !== 'custom') {
        const nextDate = nextOccurrenceDate(updated);
        const nextKey = dateUtils.getDayKey(nextDate);
        const alreadyExists = tasks.some(
          t =>
            t.id !== updated.id &&
            t.title === updated.title &&
            dateUtils.getDayKey(t.scheduledFor) === nextKey
        );

        if (!alreadyExists) {
          created = {
            ...updated,
            id: createId(),
            completed: false,
            completedAt: undefined,
            createdAt: new Date().toISOString(),
            scheduledFor: nextDate.toISOString(),
            notificationId: undefined,
          };
          try {
            const notificationId = await notifications.scheduleTaskNotification(created);
            if (notificationId) created.notificationId = notificationId;
          } catch (error) {
            console.warn('Could not schedule notification:', error);
          }
        }
      }

      await storage.updateTask(updated);
      if (created) {
        await storage.addTask(created);
      }

      setTasks(prev => {
        const mapped = prev.map(t => (t.id === updated.id ? updated : t));
        return created ? [...mapped, created] : mapped;
      });

      return updated;
    },
    [tasks]
  );

  const refreshTasks = useCallback(async () => {
    const loaded = await storage.getTasks();
    setTasks(loaded);
  }, []);

  const clearAllData = useCallback(async () => {
    try {
      await notifications.cancelAllNotifications();
    } catch (error) {
      console.warn('Could not cancel notifications:', error);
    }
    await storage.clearAll();
    setTasks([]);
    setSettings(defaultSettings);

    if (defaultSettings.notificationsEnabled) {
      try {
        await notifications.scheduleDailyReminder(defaultSettings.dailyReminderTime);
      } catch (error) {
        console.warn('Could not reschedule daily reminder:', error);
      }
    }
  }, []);

  const getFilteredTasks = useCallback(
    (filter: FilterType) => {
      const todayEnd = dateUtils.getEndOfDay(new Date());
      const filtered = tasks.filter(task => {
        const taskDate = dateUtils.getStartOfDay(task.scheduledFor);
        if (filter === 'active') return !task.completed && taskDate <= todayEnd;
        if (filter === 'completed') return task.completed;
        return taskDate <= todayEnd || task.completed;
      });

      return filtered.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime();
      });
    },
    [tasks]
  );

  const getFilterCounts = useCallback((): Record<FilterType, number> => {
    const todayEnd = dateUtils.getEndOfDay(new Date());
    const counts: Record<FilterType, number> = { all: 0, active: 0, completed: 0 };
    for (const task of tasks) {
      const taskDate = dateUtils.getStartOfDay(task.scheduledFor);
      if (task.completed) {
        counts.completed += 1;
        counts.all += 1;
      } else if (taskDate <= todayEnd) {
        counts.active += 1;
        counts.all += 1;
      }
    }
    return counts;
  }, [tasks]);

  const getStats = useCallback((): TaskStats => {
    const todayStart = dateUtils.getStartOfDay(new Date());
    const todayEnd = dateUtils.getEndOfDay(new Date());

    const todayTasks = tasks.filter(task => {
      const taskDate = dateUtils.getStartOfDay(task.scheduledFor);
      return taskDate >= todayStart && taskDate <= todayEnd;
    });

    const completed = todayTasks.filter(t => t.completed).length;
    const total = todayTasks.length;

    return {
      total,
      completed,
      pending: total - completed,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [tasks]);

  const value = useMemo<AppContextValue>(
    () => ({
      tasks,
      settings,
      loading,
      colors,
      isDark,
      themeMode: isDark ? 'dark' : 'light',
      themeSetting,
      setTheme,
      toggleTheme,
      updateSettings,
      addTask,
      updateTask,
      deleteTask,
      toggleCompletion,
      refreshTasks,
      clearAllData,
      getFilteredTasks,
      getFilterCounts,
      getStats,
    }),
    [
      tasks,
      settings,
      loading,
      colors,
      isDark,
      themeSetting,
      setTheme,
      toggleTheme,
      updateSettings,
      addTask,
      updateTask,
      deleteTask,
      toggleCompletion,
      refreshTasks,
      clearAllData,
      getFilteredTasks,
      getFilterCounts,
      getStats,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return ctx;
}
