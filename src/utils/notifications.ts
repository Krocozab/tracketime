import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { AndroidImportance } from 'expo-notifications';
import { Task } from '@/types/task';
import { storage } from './storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const notifications = {
  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('Must use physical device for push notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return null;
    }

    const token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log('Push token:', token);
    return token;
  },

  async scheduleTaskNotification(task: Task): Promise<string | null> {
    const settings = await storage.getSettings();
    if (!settings.notificationsEnabled) return null;

    const scheduledDate = new Date(task.scheduledFor);
    const now = new Date();
    
    if (scheduledDate <= now) {
      return null;
    }

    // For reminders with specific time
    if (task.reminderTime && task.type === 'reminder') {
      const [hours, minutes] = task.reminderTime.split(':').map(Number);
      scheduledDate.setHours(hours, minutes, 0, 0);
    }

    const trigger = {
      type: 'date' as const,
      date: scheduledDate,
      repeats: task.repeat === 'daily',
    } as Notifications.NotificationTriggerInput;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: task.type === 'habit' ? '🌱 Привычка' : task.type === 'task' ? '📋 Задача' : '⏰ Напоминание',
        body: task.title,
        data: { taskId: task.id },
        sound: true,
      },
      trigger,
    });

    return notificationId;
  },

  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  },

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },

  async rescheduleAllTasks(): Promise<void> {
    await this.cancelAllNotifications();
    const tasks = await storage.getTasks();
    const now = new Date();
    
    for (const task of tasks) {
      if (!task.completed) {
        const scheduledDate = new Date(task.scheduledFor);
        if (scheduledDate > now) {
          const notificationId = await this.scheduleTaskNotification(task);
          if (notificationId) {
            task.notificationId = notificationId;
            await storage.updateTask(task);
          }
        }
      }
    }
  },

  async scheduleDailyReminder(time: string): Promise<void> {
    const settings = await storage.getSettings();
    if (!settings.notificationsEnabled) return;

    const [hours, minutes] = time.split(':').map(Number);
    const trigger = {
      type: 'calendar' as const,
      hour: hours,
      minute: minutes,
      repeats: true,
    } as Notifications.NotificationTriggerInput;

    await Notifications.cancelScheduledNotificationAsync('daily-reminder');
    
    await Notifications.scheduleNotificationAsync({
      identifier: 'daily-reminder',
      content: {
        title: '📅 План на день',
        body: 'Проверьте свои задачи и привычки на сегодня',
        data: { type: 'daily-reminder' },
        sound: true,
      },
      trigger,
    });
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
    return await Notifications.getBadgeCountAsync();
  },

  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  },
};

if (Platform.OS === 'android') {
  Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#2563EB',
    sound: 'default',
    enableVibrate: true,
    enableLights: true,
  });
}