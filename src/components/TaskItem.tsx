import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, TextStyle } from 'react-native';
import { Task, TaskType } from '@/types/task';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { dateUtils } from '@/utils/date';

interface TaskItemProps {
  task: Task;
  onToggle: () => void;
  onPress?: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}

const typeIcons: Record<TaskType, string> = {
  habit: '🌱',
  task: '📋',
  reminder: '⏰',
};

const typeLabels: Record<TaskType, string> = {
  habit: 'Привычка',
  task: 'Задача',
  reminder: 'Напоминание',
};

const typeColors: Record<TaskType, string> = {
  habit: '#10B981',
  task: '#2563EB',
  reminder: '#F59E0B',
};

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onToggle,
  onPress,
  onDelete,
  showDelete = false,
}) => {
  const { colors } = useTheme();
  const typeColor = typeColors[task.type];
  const isOverdue = !task.completed && dateUtils.isPast(task.scheduledFor) && !dateUtils.isToday(task.scheduledFor);

  const handlePress = () => {
    if (onPress) onPress();
  };

  const handleToggle = () => {
    onToggle();
  };

  const handleDelete = () => {
    if (onDelete) onDelete();
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderLeftColor: task.completed ? colors.success : typeColor,
          opacity: task.completed ? 0.7 : 1,
        },
        onPress && styles.pressable,
      ]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <View style={styles.leftSection}>
        <TouchableOpacity
          style={[
            styles.checkbox,
            {
              backgroundColor: task.completed ? typeColor : 'transparent',
              borderColor: task.completed ? typeColor : (isOverdue ? colors.error : colors.border),
            },
          ]}
          onPress={handleToggle}
          activeOpacity={0.8}
          accessibilityLabel={task.completed ? 'Отметить как невыполненное' : 'Отметить как выполненное'}
        >
          {task.completed && (
            <Text style={styles.checkmark}>✓</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={[styles.content, { flex: 1 }]}>
        <View style={styles.header}>
          <View style={styles.typeBadge}>
            <Text style={[
              styles.typeIcon,
              { color: typeColor }
            ]}>
              {typeIcons[task.type]}
            </Text>
            <Text style={[
              styles.typeLabel,
              { color: typeColor }
            ]}>
              {typeLabels[task.type]}
            </Text>
          </View>
          
          {task.reminderTime && (
            <View style={styles.timeBadge}>
              <Text style={styles.timeText}>🕐 {task.reminderTime}</Text>
            </View>
          )}
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              textDecorationLine: task.completed ? 'line-through' : 'none',
              opacity: task.completed ? 0.6 : 1,
            },
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        {task.description && (
          <Text
            style={[
              styles.description,
              {
                color: colors.textSecondary,
                textDecorationLine: task.completed ? 'line-through' : 'none',
                opacity: task.completed ? 0.5 : 1,
              },
            ]}
            numberOfLines={1}
          >
            {task.description}
          </Text>
        )}

        <View style={styles.footer}>
          <Text style={[
            styles.dateText,
            {
              color: isOverdue ? colors.error : colors.textMuted,
              fontWeight: isOverdue ? FontWeight.semibold : FontWeight.regular,
            },
          ]}>
            {dateUtils.getRelativeDayLabel(task.scheduledFor)}
            {task.reminderTime && !dateUtils.isToday(task.scheduledFor) && `, ${task.reminderTime}`}
          </Text>

          {task.repeat && (
            <View style={styles.repeatBadge}>
              <Text style={styles.repeatText}>🔄 {getRepeatLabel(task.repeat)}</Text>
            </View>
          )}
        </View>
      </View>

      {showDelete && onDelete && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={handleDelete}
          activeOpacity={0.7}
          accessibilityLabel="Удалить задачу"
        >
          <Text style={styles.deleteIcon}>🗑</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

function getRepeatLabel(repeat: Task['repeat']): string {
  switch (repeat) {
    case 'daily': return 'Ежедневно';
    case 'weekly': return 'Еженедельно';
    case 'monthly': return 'Ежемесячно';
    case 'custom': return 'По расписанию';
    default: return '';
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.md,
    minHeight: 72,
  },
  pressable: {},
  leftSection: {
    paddingTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.light.surfaceSecondary,
  },
  typeIcon: {
    fontSize: FontSize.xs,
  },
  typeLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  timeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.light.warningLight,
  },
  timeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.light.warning,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    lineHeight: 22,
  },
  description: {
    fontSize: FontSize.sm,
    lineHeight: 20,
    marginTop: Spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  dateText: {
    fontSize: FontSize.xs,
  },
  repeatBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.light.primaryLight,
  },
  repeatText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    color: Colors.light.primary,
  },
  deleteButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.light.errorLight,
  },
  deleteIcon: {
    fontSize: FontSize.md,
  },
});