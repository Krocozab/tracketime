import { useState, useEffect, useCallback } from 'react';
import { Task, FilterType } from '@/types/task';
import { storage } from '@/utils/storage';
import { notifications } from '@/utils/notifications';
import { v4 as uuidv4 } from 'uuid';
import { dateUtils } from '@/utils/date';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const loadedTasks = await storage.getTasks();
    setTasks(loadedTasks);
    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const loadedTasks = await storage.getTasks();
      if (mounted) {
        setTasks(loadedTasks);
        setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const addTask = useCallback(async (taskData: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>) => {
    const newTask: Task = {
      ...taskData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      completed: false,
    };

    await storage.addTask(newTask);
    
    // Schedule notification if needed
    if (!newTask.completed) {
      const notificationId = await notifications.scheduleTaskNotification(newTask);
      if (notificationId) {
        newTask.notificationId = notificationId;
        await storage.updateTask(newTask);
      }
    }
    
    setTasks(prev => [...prev, newTask]);
    return newTask;
  }, []);

  const updateTask = useCallback(async (updatedTask: Task) => {
    await storage.updateTask(updatedTask);
    
    // Reschedule notification
    if (updatedTask.notificationId) {
      await notifications.cancelNotification(updatedTask.notificationId);
    }
    
    if (!updatedTask.completed) {
      const notificationId = await notifications.scheduleTaskNotification(updatedTask);
      if (notificationId) {
        updatedTask.notificationId = notificationId;
        await storage.updateTask(updatedTask);
      }
    }
    
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
  }, []);

  const deleteTask = useCallback(async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task?.notificationId) {
      await notifications.cancelNotification(task.notificationId);
    }
    await storage.deleteTask(taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  }, [tasks]);

  const toggleCompletion = useCallback(async (taskId: string) => {
    const updatedTask = await storage.toggleTaskCompletion(taskId);
    if (updatedTask) {
      if (updatedTask.notificationId) {
        await notifications.cancelNotification(updatedTask.notificationId);
      }
      
      // If it's a recurring task, create next occurrence
      if (updatedTask.completed && updatedTask.repeat && updatedTask.repeat !== 'custom') {
        const nextDate = dateUtils.addDays(updatedTask.scheduledFor, 1);
        const nextTask: Task = {
          ...updatedTask,
          id: uuidv4(),
          scheduledFor: nextDate.toISOString(),
          completed: false,
          completedAt: undefined,
          createdAt: new Date().toISOString(),
        };
        await storage.addTask(nextTask);
        const notificationId = await notifications.scheduleTaskNotification(nextTask);
        if (notificationId) {
          nextTask.notificationId = notificationId;
          await storage.updateTask(nextTask);
        }
        setTasks(prev => [...prev, nextTask]);
      }
      
      setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));
    }
    return updatedTask;
  }, []);

  const getFilteredTasks = useCallback(() => {
    const now = new Date();
    const todayEnd = dateUtils.getEndOfDay(now);

    let filtered = tasks.filter(task => {
      const taskDate = dateUtils.getStartOfDay(task.scheduledFor);
      
      switch (filter) {
        case 'active':
          return !task.completed && taskDate <= todayEnd;
        case 'completed':
          return task.completed;
        case 'all':
        default:
          return taskDate <= todayEnd || task.completed;
      }
    });

    // Sort: incomplete first, then by scheduled time
    filtered.sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      return new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime();
    });

    return filtered;
  }, [tasks, filter]);

  const getTasksForDate = useCallback((date: Date) => {
    const dayStart = dateUtils.getStartOfDay(date);
    const dayEnd = dateUtils.getEndOfDay(date);
    
    return tasks.filter(task => {
      const taskDate = dateUtils.getStartOfDay(task.scheduledFor);
      return taskDate >= dayStart && taskDate <= dayEnd;
    });
  }, [tasks]);

  const getStats = useCallback(() => {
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

  return {
    tasks,
    filter,
    setFilter,
    loading,
    addTask,
    updateTask,
    deleteTask,
    toggleCompletion,
    getFilteredTasks,
    getTasksForDate,
    getStats,
    refresh: loadTasks,
  };
}