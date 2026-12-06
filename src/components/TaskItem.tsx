import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Task, TaskType } from '@/types/task';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { dateUtils } from '@/utils/date';

interface TaskItemProps {
  task: Task;
  onToggle: () => void;
  onPress?: () => void;
  onDelete?: () => void;
  showDelete?: boolean;
}

const TYPE_ICONS: Record<TaskType, string> = {
  habit: '🌱',
  task: '📋',
  reminder: '⏰',
};

const TYPE_LABELS: Record<TaskType, string> = {
  habit: 'Привычка',
  task: 'Задача',
  reminder: 'Напоминание',
};

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onToggle,
  onPress,
  onDelete,
  showDelete = false,
}) => {
  const { colors } = useTheme();
  const accent =
    task.type === 'habit' ? colors.success : task.type === 'task' ? colors.primary : colors.warning;
  const isOverdue =
    !task.completed && dateUtils.isPast(task.scheduledFor) && !dateUtils.isToday(task.scheduledFor);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderLeftColor: task.completed ? colors.success : accent,
        },
      ]}
    >
      <TouchableOpacity
        onPress={onToggle}
        style={styles.checkHit}
        activeOpacity={0.7}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
        accessibilityLabel={task.completed ? 'Отметить как невыполненное' : 'Отметить как выполненное'}
      >
        <View
          style={[
            styles.checkbox,
            {
              borderColor: task.completed ? colors.success : isOverdue ? colors.error : colors.border,
              backgroundColor: task.completed ? colors.success : 'transparent',
            },
          ]}
        >
          {task.completed ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.body}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityHint={onPress ? 'Открыть задачу для редактирования' : undefined}
      >
        <View style={styles.metaRow}>
          <View style={[styles.typeBadge, { backgroundColor: `${accent}1F` }]}>
            <Text style={[styles.typeText, { color: accent }]}>
              {TYPE_ICONS[task.type]} {TYPE_LABELS[task.type]}
            </Text>
          </View>
          {task.reminderTime ? (
            <Text style={[styles.timeText, { color: colors.textSecondary }]}>🕐 {task.reminderTime}</Text>
          ) : null}
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              textDecorationLine: task.completed ? 'line-through' : 'none',
              opacity: task.completed ? 0.55 : 1,
            },
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        {task.description ? (
          <Text
            style={[
              styles.description,
              {
                color: colors.textSecondary,
                textDecorationLine: task.completed ? 'line-through' : 'none',
                opacity: task.completed ? 0.5 : 1,
              },
            ]}
            numberOfLines={2}
          >
            {task.description}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text
            style={[
              styles.dateText,
              {
                color: isOverdue ? colors.error : colors.textMuted,
                fontWeight: isOverdue ? FontWeight.semibold : FontWeight.regular,
              },
            ]}
            numberOfLines={1}
          >
            {isOverdue ? 'Просрочено · ' : ''}
            {dateUtils.getRelativeDayLabel(task.scheduledFor)}
          </Text>

          {task.repeat ? (
            <Text style={[styles.repeatText, { color: colors.primary }]}>
              🔄 {getRepeatLabel(task.repeat)}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>

      {showDelete && onDelete ? (
        <TouchableOpacity
          style={styles.deleteHit}
          onPress={onDelete}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Удалить задачу"
        >
          <Text style={styles.deleteIcon}>🗑</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

function getRepeatLabel(repeat: Task['repeat']): string {
  switch (repeat) {
    case 'daily':
      return 'Ежедневно';
    case 'weekly':
      return 'Еженедельно';
    case 'monthly':
      return 'Ежемесячно';
    case 'custom':
      return 'По расписанию';
    default:
      return '';
  }
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.sm + 2,
    paddingRight: Spacing.sm + 2,
    paddingLeft: Spacing.xs,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  checkHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: FontWeight.bold,
  },
  body: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 2,
    gap: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  typeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  typeText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
  },
  timeText: {
    fontSize: 11,
    fontWeight: FontWeight.medium,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    lineHeight: 22,
  },
  description: {
    fontSize: FontSize.sm,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: 2,
  },
  dateText: {
    fontSize: FontSize.xs,
    flexShrink: 1,
  },
  repeatText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  deleteHit: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.xs,
    marginTop: 2,
    opacity: 0.75,
  },
  deleteIcon: {
    fontSize: 16,
  },
});
