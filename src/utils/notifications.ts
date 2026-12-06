import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { Task } from '@/types/task';
import { storage } from './storage';

const CHANNEL_ID = 'default';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Напоминания',
      description: 'Задачи, привычки и ежедневные напоминания',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
      sound: 'default',
      enableVibrate: true,
      enableLights: true,
      showBadge: true,
    });
  } catch (error) {
    console.warn('Could not create notification channel:', error);
  }
}

function buildTrigger(task: Task): Notifications.NotificationTriggerInput | null {
  const scheduled = new Date(task.scheduledFor);
  if (Number.isNaN(scheduled.getTime())) return null;

  let hours = scheduled.getHours();
  let minutes = scheduled.getMinutes();

  if (task.reminderTime) {
    const parts = task.reminderTime.split(':').map(Number);
    if (parts.length === 2 && parts.every(n => Number.isFinite(n))) {
      hours = parts[0];
      minutes = parts[1];
    }
  }

  if (task.repeat === 'daily') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hours,
      minute: minutes,
      channelId: CHANNEL_ID,
    };
  }

  if (task.repeat === 'weekly') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: scheduled.getDay() + 1,
      hour: hours,
      minute: minutes,
      channelId: CHANNEL_ID,
    };
  }

  if (task.repeat === 'monthly') {
    return {
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      day: scheduled.getDate(),
      hour: hours,
      minute: minutes,
      channelId: CHANNEL_ID,
    };
  }

  if (scheduled.getTime() <= Date.now()) return null;

  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: scheduled,
    channelId: CHANNEL_ID,
  };
}

export const notifications = {
  /** Creates the Android channel (needed before the permission prompt) and asks for permission. */
  async ensurePermissions(): Promise<boolean> {
    await ensureChannel();
    try {
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return true;
      if (current.canAskAgain === false) return false;
      const requested = await Notifications.requestPermissionsAsync();
      return requested.granted === true;
    } catch (error) {
      console.warn('Could not request notification permission:', error);
      return false;
    }
  },

  async getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
    try {
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return 'granted';
      return current.canAskAgain === false ? 'denied' : 'undetermined';
    } catch {
      return 'undetermined';
    }
  },

  async scheduleTaskNotification(task: Task): Promise<string | null> {
    if (task.completed) return null;

    const settings = await storage.getSettings();
    if (!settings.notificationsEnabled) return null;

    const trigger = buildTrigger(task);
    if (!trigger) return null;

    try {
      return await Notifications.scheduleNotificationAsync({
        content: {
          title:
            task.type === 'habit'
              ? '🌱 Привычка'
              : task.type === 'task'
                ? '📋 Задача'
                : '⏰ Напоминание',
          body: task.title,
          data: { taskId: task.id },
          sound: true,
        },
        trigger,
      });
    } catch (error) {
      console.warn('Could not schedule notification:', error);
      return null;
    }
  },

  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.warn('Could not cancel notification:', error);
    }
  },

  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.warn('Could not cancel notifications:', error);
    }
  },

  async rescheduleAllTasks(): Promise<void> {
    await this.cancelAllNotifications();

    const settings = await storage.getSettings();
    if (!settings.notificationsEnabled) return;

    await this.scheduleDailyReminder(settings.dailyReminderTime);

    const tasks = await storage.getTasks();
    for (const task of tasks) {
      if (task.completed) continue;
      const notificationId = await this.scheduleTaskNotification(task);
      if (notificationId) {
        task.notificationId = notificationId;
        await storage.updateTask(task);
      }
    }
  },

  async scheduleDailyReminder(time: string): Promise<void> {
    const settings = await storage.getSettings();
    if (!settings.notificationsEnabled) return;

    const [hours, minutes] = time.split(':').map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return;

    try {
      await Notifications.cancelScheduledNotificationAsync('daily-reminder');
    } catch {
      // nothing scheduled yet
    }

    try {
      await Notifications.scheduleNotificationAsync({
        identifier: 'daily-reminder',
        content: {
          title: '📅 План на день',
          body: 'Проверьте свои задачи и привычки на сегодня',
          data: { type: 'daily-reminder' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: hours,
          minute: minutes,
          channelId: CHANNEL_ID,
        },
      });
    } catch (error) {
      console.warn('Could not schedule daily reminder:', error);
    }
  },

  async sendTestNotification(): Promise<boolean> {
    const granted = await this.ensurePermissions();
    if (!granted) return false;
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'TrackTime',
          body: 'Уведомления работают ✅',
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 2,
          channelId: CHANNEL_ID,
        },
      });
      return true;
    } catch (error) {
      console.warn('Could not send test notification:', error);
      return false;
    }
  },

  addNotificationListener(
    onReceive: (notification: Notifications.Notification) => void,
    onResponse: (response: Notifications.NotificationResponse) => void
  ) {
    const receiveListener = Notifications.addNotificationReceivedListener(onReceive);
    const responseListener = Notifications.addNotificationResponseReceivedListener(onResponse);

    return () => {
      receiveListener.remove();
      responseListener.remove();
    };
  },

  async getBadgeCount(): Promise<number> {
    return Notifications.getBadgeCountAsync();
  },

  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  },
};

void ensureChannel();
