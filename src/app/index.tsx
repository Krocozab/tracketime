import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Platform, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Task, FilterType } from '@/types/task';
import { Colors, Spacing, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { useTasks } from '@/hooks/useTasks';
import { useSettings } from '@/hooks/useSettings';
import { notifications } from '@/utils/notifications';
import { Header } from '@/components/Header';
import { TaskItem } from '@/components/TaskItem';
import { FilterTabs } from '@/components/FilterTabs';
import { StatsCard } from '@/components/StatsCard';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { TaskModal } from '@/components/TaskModal';
import { dateUtils } from '@/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, themeMode } = useTheme();
  const { settings, loading: settingsLoading } = useSettings();
  const {
    tasks,
    filter,
    setFilter,
    loading,
    getFilteredTasks,
    getStats,
    toggleCompletion,
    deleteTask,
    refresh,
    addTask,
    updateTask,
  } = useTasks();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showFab, setShowFab] = useState(true);

  const filteredTasks = getFilteredTasks();
  const stats = getStats();

  const filterCounts = {
    all: tasks.filter(t => dateUtils.getStartOfDay(t.scheduledFor) <= dateUtils.getEndOfDay(new Date()) || t.completed).length,
    active: tasks.filter(t => !t.completed && dateUtils.getStartOfDay(t.scheduledFor) <= dateUtils.getEndOfDay(new Date())).length,
    completed: tasks.filter(t => t.completed).length,
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    await notifications.rescheduleAllTasks();
    setRefreshing(false);
  };

  const handleAddTask = () => {
    setEditingTask(null);
    setModalVisible(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setModalVisible(true);
  };

  const handleSaveTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>) => {
    if (editingTask) {
      await updateTask({ ...editingTask, ...taskData });
    } else {
      await addTask(taskData);
    }
    setModalVisible(false);
    setEditingTask(null);
  };

  const handleToggleComplete = async (taskId: string) => {
    await toggleCompletion(taskId);
  };

  const handleDelete = async (taskId: string) => {
    await deleteTask(taskId);
  };

  const handleFabPress = () => {
    handleAddTask();
  };

  const handleSettingsPress = () => {
    router.push('/settings');
  };

  // Scroll handling for FAB
  const handleScroll = useCallback((event: any) => {
    const offset = event.nativeEvent.contentOffset.y;
    setShowFab(offset < 100);
  }, []);

  if (loading || settingsLoading) {
    return (
      <View style={[
        styles.loadingContainer,
        { backgroundColor: colors.background }
      ]}>
        <Text style={[
          styles.loadingText,
          { color: colors.textSecondary }
        ]}>
          Загрузка...
        </Text>
      </View>
    );
  }

  return (
    <View style={[
      styles.container,
      { backgroundColor: colors.background }
    ]}>
      <Header
        title="Сегодня"
        subtitle={dateUtils.formatDate(new Date(), 'EEEE, d MMMM')}
        rightAction={
          <TouchableOpacity onPress={handleSettingsPress} style={styles.headerButton} activeOpacity={0.7}>
            <Text style={styles.headerIcon}>⚙️</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
        onScroll={handleScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <StatsCard
            label="Всего задач"
            value={stats.total}
            icon="📋"
            color={colors.primary}
            trend={stats.total > 0 ? { value: Math.round((stats.completed / stats.total) * 100), label: 'выполнено' } : undefined}
          />
          <StatsCard
            label="Выполнено"
            value={stats.completed}
            icon="✅"
            color={colors.success}
          />
          <StatsCard
            label="Осталось"
            value={stats.pending}
            icon="⏳"
            color={colors.warning}
          />
        </View>

        {/* Filter Tabs */}
        <FilterTabs
          activeFilter={filter}
          onFilterChange={setFilter}
          counts={filterCounts}
        />

        {/* Tasks List */}
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={filter === 'completed' ? '✅' : filter === 'active' ? '⏳' : '📋'}
            title={
              filter === 'completed'
                ? 'Пока нет выполненных задач'
                : filter === 'active'
                ? 'Нет активных задач на сегодня'
                : 'Задач на сегодня нет'
            }
            message={
              filter === 'completed'
                ? 'Выполните несколько задач, и они появятся здесь'
                : filter === 'active'
                ? 'Все задачи на сегодня выполнены! 🎉'
                : 'Добавьте первую задачу или привычку'
            }
            actionLabel={filter !== 'completed' ? 'Добавить задачу' : undefined}
            onAction={filter !== 'completed' ? handleAddTask : undefined}
          />
        ) : (
          <View style={styles.tasksList}>
            {filteredTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={() => handleToggleComplete(task.id)}
                onPress={() => handleEditTask(task)}
                onDelete={() => handleDelete(task.id)}
                showDelete={true}
              />
            ))}
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* FAB */}
      {showFab && (
        <TouchableOpacity
          style={[
            styles.fab,
            { backgroundColor: colors.primary }
          ]}
          onPress={handleFabPress}
          activeOpacity={0.9}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      )}

      {/* Task Modal */}
      <TaskModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
        editing={!!editingTask}
      />
    </View>
  );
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    gap: Spacing.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  tasksList: {
    gap: Spacing.md,
  },
  bottomSpacer: {
    height: 100,
  },
  headerButton: {
    padding: Spacing.xs,
  },
  headerIcon: {
    fontSize: FontSize.lg,
  },
  fab: {
    position: 'absolute',
    bottom: Spacing.xl,
    right: Spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.light.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabIcon: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
    color: '#FFFFFF',
  },
});