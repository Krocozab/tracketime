export type TaskType = 'habit' | 'task' | 'reminder';

export interface Task {
  id: string;
  title: string;
  description?: string;
  type: TaskType;
  completed: boolean;
  completedAt?: string; // ISO date string
  createdAt: string; // ISO date string
  scheduledFor: string; // ISO date string (date only for habits/tasks, date+time for reminders)
  repeat?: 'daily' | 'weekly' | 'monthly' | 'custom';
  repeatDays?: number[]; // 0-6 for Sunday-Saturday, used when repeat === 'custom'
  reminderTime?: string; // HH:mm format for reminders
  notificationId?: string; // For scheduling notifications
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
}

export type FilterType = 'all' | 'active' | 'completed';