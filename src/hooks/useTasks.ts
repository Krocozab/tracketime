import { useState } from 'react';
import { FilterType } from '@/types/task';
import { useApp } from '@/context/AppContext';

export function useTasks() {
  const app = useApp();
  const [filter, setFilter] = useState<FilterType>('all');

  return {
    tasks: app.tasks,
    filter,
    setFilter,
    loading: app.loading,
    addTask: app.addTask,
    updateTask: app.updateTask,
    deleteTask: app.deleteTask,
    toggleCompletion: app.toggleCompletion,
    getFilteredTasks: () => app.getFilteredTasks(filter),
    getFilterCounts: app.getFilterCounts,
    getStats: app.getStats,
    refresh: app.refreshTasks,
  };
}
