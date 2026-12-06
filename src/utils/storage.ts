import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task } from '@/types/task';

const TASKS_KEY = 'habit_tracker_tasks';
const SETTINGS_KEY = 'habit_tracker_settings';

export interface AppSettings {
  notificationsEnabled: boolean;
  dailyReminderTime: string; // HH:mm
  theme: 'light' | 'dark' | 'system';
}

export const defaultSettings: AppSettings = {
  notificationsEnabled: true,
  dailyReminderTime: '09:00',
  theme: 'system',
};

export const storage = {
  // Tasks
  async getTasks(): Promise<Task[]> {
    try {
      const data = await AsyncStorage.getItem(TASKS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading tasks:', error);
      return [];
    }
  },

  async saveTasks(tasks: Task[]): Promise<void> {
    try {
      await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error('Error saving tasks:', error);
    }
  },

  async addTask(task: Task): Promise<void> {
    const tasks = await this.getTasks();
    tasks.push(task);
    await this.saveTasks(tasks);
  },

  async updateTask(updatedTask: Task): Promise<void> {
    const tasks = await this.getTasks();
    const index = tasks.findIndex(t => t.id === updatedTask.id);
    if (index !== -1) {
      tasks[index] = updatedTask;
      await this.saveTasks(tasks);
    }
  },

  async deleteTask(taskId: string): Promise<void> {
    const tasks = await this.getTasks();
    const filtered = tasks.filter(t => t.id !== taskId);
    await this.saveTasks(filtered);
  },

  async toggleTaskCompletion(taskId: string): Promise<Task | null> {
    const tasks = await this.getTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      task.completedAt = task.completed ? new Date().toISOString() : undefined;
      await this.saveTasks(tasks);
      return task;
    }
    return null;
  },

  // Settings
  async getSettings(): Promise<AppSettings> {
    try {
      const data = await AsyncStorage.getItem(SETTINGS_KEY);
      return data ? { ...defaultSettings, ...JSON.parse(data) } : { ...defaultSettings };
    } catch (error) {
      console.error('Error loading settings:', error);
      return { ...defaultSettings };
    }
  },

  async saveSettings(settings: Partial<AppSettings>): Promise<void> {
    try {
      const current = await this.getSettings();
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, ...settings }));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  },

  // Clear all data (for testing)
  async clearAll(): Promise<void> {
    await AsyncStorage.removeItem(TASKS_KEY);
    await AsyncStorage.removeItem(SETTINGS_KEY);
  },
};