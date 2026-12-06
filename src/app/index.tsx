import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Task } from '@/types/task';
import { Spacing, FontSize } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { useTasks } from '@/hooks/useTasks';
import { notifications } from '@/utils/notifications';
import { Header } from '@/components/Header';
import { TaskItem } from '@/components/TaskItem';
import { FilterTabs } from '@/components/FilterTabs';
import { ProgressCard } from '@/components/ProgressCard';
import { EmptyState } from '@/components/EmptyState';
import { TaskModal, TaskModalProps } from '@/components/TaskModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { dateUtils } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const {
    filter,
    setFilter,
    loading,
    getFilteredTasks,
    getFilterCounts,
    toggleCompletion,
    deleteTask,
    refresh,
    addTask,
    updateTask,
  } = useTasks();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const filteredTasks = getFilteredTasks();
  const counts = getFilterCounts();
  const completionRate = counts.all > 0 ? Math.round((counts.completed / counts.all) * 100) : 0;

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
      await notifications.rescheduleAllTasks();
    } catch (error) {
      console.warn('Refresh failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const handleAddTask = useCallback(() => {
    setEditingTask(null);
    setModalKey(key => key + 1);
    setModalVisible(true);
  }, []);

  const handleEditTask = useCallback((task: Task) => {
    setEditingTask(task);
    setModalKey(key => key + 1);
    setModalVisible(true);
  }, []);

  const handleSaveTask: TaskModalProps['onSave'] = async taskData => {
    if (editingTask) {
      await updateTask({ ...editingTask, ...taskData });
    } else {
      await addTask(taskData);
    }
    setEditingTask(null);
  };

  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    setEditingTask(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const target = taskToDelete;
    setTaskToDelete(null);
    if (target) {
      await deleteTask(target.id);
    }
  }, [deleteTask, taskToDelete]);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Загрузка...</Text>
      </View>
    );
  }

  const emptyCopy = {
    all: {
      icon: '📋',
      title: 'Задач на сегодня нет',
      message: 'Добавьте первую задачу или привычку — это займёт пару секунд',
    },
    active: {
      icon: '🎉',
      title: 'Всё выполнено!',
      message: 'На сегодня активных задач не осталось',
    },
    completed: {
      icon: '✅',
      title: 'Пока ничего не выполнено',
      message: 'Отмечайте задачи галочкой, и они появятся здесь',
    },
  }[filter];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title="Сегодня"
        subtitle={capitalize(dateUtils.formatDate(new Date(), 'EEEE, d MMMM'))}
        rightAction={<Text style={styles.headerIcon}>⚙️</Text>}
        onRightPress={() => router.push('/settings')}
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressBackgroundColor={colors.surface}
          />
        }
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <ProgressCard
          total={counts.all}
          completed={counts.completed}
          pending={counts.active}
          rate={completionRate}
        />

        <FilterTabs activeFilter={filter} onFilterChange={setFilter} counts={counts} />

        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={emptyCopy.icon}
            title={emptyCopy.title}
            message={emptyCopy.message}
            actionLabel={filter === 'completed' ? undefined : 'Добавить задачу'}
            onAction={filter === 'completed' ? undefined : handleAddTask}
          />
        ) : (
          <View style={styles.tasksList}>
            {filteredTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => toggleCompletion(task.id)}
                onPress={() => handleEditTask(task)}
                onDelete={() => setTaskToDelete(task)}
                showDelete
              />
            ))}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary, bottom: insets.bottom + 20 }]}
        onPress={handleAddTask}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Добавить задачу"
      >
        <View style={styles.plusHorizontal} />
        <View style={styles.plusVertical} />
      </TouchableOpacity>

      <TaskModal
        key={modalKey}
        visible={modalVisible}
        onClose={handleCloseModal}
        onSave={handleSaveTask}
        initialTask={editingTask}
        editing={!!editingTask}
      />

      <ConfirmDialog
        visible={!!taskToDelete}
        title="Удалить задачу?"
        message={taskToDelete ? `«${taskToDelete.title}» будет удалена без возможности восстановления.` : undefined}
        confirmLabel="Удалить"
        destructive
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: FontSize.md,
  },
  headerIcon: {
    fontSize: FontSize.xl,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  tasksList: {
    gap: Spacing.sm,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  plusHorizontal: {
    position: 'absolute',
    width: 24,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  plusVertical: {
    position: 'absolute',
    width: 2.5,
    height: 24,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
});
