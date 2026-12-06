import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Task, TaskType } from '@/types/task';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Button } from './Button';
import { Input } from './Input';
import { DateTimePickerSheet } from './DateTimePickerSheet';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { dateUtils, parseISO } from '@/utils/date';

export interface TaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (
    task: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>
  ) => void | Promise<void>;
  initialTask?: Task | null;
  editing?: boolean;
}

const TASK_TYPES: { value: TaskType; label: string; icon: string }[] = [
  { value: 'habit', label: 'Привычка', icon: '🌱' },
  { value: 'task', label: 'Задача', icon: '📋' },
  { value: 'reminder', label: 'Напоминание', icon: '⏰' },
];

const REPEAT_OPTIONS: { value: Task['repeat']; label: string }[] = [
  { value: undefined, label: 'Не повторять' },
  { value: 'daily', label: 'Каждый день' },
  { value: 'weekly', label: 'Каждую неделю' },
  { value: 'monthly', label: 'Каждый месяц' },
];

const DEFAULT_TIME = '09:00';

export const TaskModal: React.FC<TaskModalProps> = ({
  visible,
  onClose,
  onSave,
  initialTask = null,
  editing = false,
}) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    isListening,
    transcript,
    error: speechError,
    startListening,
    stopListening,
    clearTranscript,
  } = useSpeechRecognition();

  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [type, setType] = useState<TaskType>(initialTask?.type ?? 'task');
  const [date, setDate] = useState(() =>
    initialTask ? dateUtils.getDayKey(initialTask.scheduledFor) : dateUtils.getDayKey(new Date())
  );
  const [time, setTime] = useState(() =>
    initialTask
      ? initialTask.reminderTime || dateUtils.formatTime(initialTask.scheduledFor)
      : DEFAULT_TIME
  );
  const [repeat, setRepeat] = useState<Task['repeat']>(initialTask?.repeat);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  const dateValue = useMemo(() => parseISO(date), [date]);
  const timeValue = useMemo(
    () => dateUtils.combineDateAndTime(parseISO(date), time),
    [date, time]
  );

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Нужно название', 'Введите название задачи или привычки');
      return;
    }

    const scheduledFor = dateUtils.combineDateAndTime(parseISO(date), time);
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        type,
        scheduledFor: scheduledFor.toISOString(),
        repeat,
        reminderTime: time,
      });
      onClose();
    } catch (error) {
      console.warn('Could not save task:', error);
      Alert.alert('Ошибка', 'Не удалось сохранить задачу. Попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  const handleVoiceInput = async () => {
    if (isListening) {
      await stopListening();
      const text = transcript.trim();
      if (text) {
        setTitle(prev => (prev.trim() ? `${prev.trim()} ${text}` : text));
      }
      clearTranscript();
    } else {
      await startListening();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Закрыть" />

        <KeyboardAvoidingView
          behavior="padding"
          style={styles.keyboardView}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                paddingBottom: Math.max(insets.bottom, Spacing.sm),
              },
            ]}
          >
            <View style={[styles.grabber, { backgroundColor: colors.border }]} />

            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                {editing ? 'Редактировать' : 'Новая задача'}
              </Text>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.closeButton, { backgroundColor: colors.surfaceSecondary }]}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Закрыть"
              >
                <Text style={[styles.closeIcon, { color: colors.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Тип</Text>
                <View style={styles.typeRow}>
                  {TASK_TYPES.map(item => {
                    const active = type === item.value;
                    const accent =
                      item.value === 'habit'
                        ? colors.success
                        : item.value === 'task'
                          ? colors.primary
                          : colors.warning;
                    return (
                      <TouchableOpacity
                        key={item.value}
                        style={[
                          styles.typeButton,
                          {
                            backgroundColor: active ? `${accent}1F` : colors.surfaceSecondary,
                            borderColor: active ? accent : colors.border,
                          },
                        ]}
                        onPress={() => setType(item.value)}
                        activeOpacity={0.8}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                      >
                        <Text style={styles.typeIcon}>{item.icon}</Text>
                        <Text
                          style={[
                            styles.typeLabel,
                            { color: active ? accent : colors.textSecondary },
                            active && styles.typeLabelActive,
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.section}>
                <Input
                  label="Название"
                  placeholder="Например: Утренняя пробежка"
                  value={title}
                  onChangeText={setTitle}
                  returnKeyType="done"
                  maxLength={120}
                />

                <TouchableOpacity
                  style={[
                    styles.voiceButton,
                    {
                      backgroundColor: isListening ? `${colors.error}1F` : colors.surfaceSecondary,
                      borderColor: isListening ? colors.error : colors.border,
                    },
                  ]}
                  onPress={handleVoiceInput}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={isListening ? 'Остановить диктовку' : 'Продиктовать задачу'}
                >
                  <Text style={styles.voiceIcon}>{isListening ? '🔴' : '🎤'}</Text>
                  <Text style={[styles.voiceLabel, { color: isListening ? colors.error : colors.text }]}>
                    {isListening ? 'Идёт запись — нажмите, чтобы вставить' : 'Продиктовать голосом'}
                  </Text>
                </TouchableOpacity>

                {isListening ? (
                  <Text style={[styles.hint, { color: colors.primary }]} numberOfLines={3}>
                    «{transcript || 'Слушаю...'}»
                  </Text>
                ) : null}
                {speechError ? (
                  <Text style={[styles.hint, { color: colors.error }]}>{speechError}</Text>
                ) : null}
              </View>

              <View style={styles.section}>
                <Input
                  label="Описание (необязательно)"
                  placeholder="Детали задачи..."
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
              </View>

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Когда</Text>
                <View style={styles.row}>
                  <TouchableOpacity
                    style={[
                      styles.pickerButton,
                      { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                    ]}
                    onPress={() => setShowDatePicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.pickerIcon}>📅</Text>
                    <View style={styles.pickerText}>
                      <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>Дата</Text>
                      <Text style={[styles.pickerValue, { color: colors.text }]} numberOfLines={1}>
                        {dateUtils.formatDate(date, 'd MMM, EEE')}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.pickerButton,
                      { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                    ]}
                    onPress={() => setShowTimePicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.pickerIcon}>🕐</Text>
                    <View style={styles.pickerText}>
                      <Text style={[styles.pickerLabel, { color: colors.textMuted }]}>Время</Text>
                      <Text style={[styles.pickerValue, { color: colors.text }]}>{time}</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Повторение</Text>
                <View style={styles.repeatRow}>
                  {REPEAT_OPTIONS.map(option => {
                    const active = repeat === option.value;
                    return (
                      <TouchableOpacity
                        key={option.value || 'none'}
                        style={[
                          styles.repeatButton,
                          {
                            backgroundColor: active ? `${colors.primary}1F` : colors.surfaceSecondary,
                            borderColor: active ? colors.primary : colors.border,
                          },
                        ]}
                        onPress={() => setRepeat(option.value)}
                        activeOpacity={0.8}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                      >
                        <Text
                          style={[
                            styles.repeatLabel,
                            { color: active ? colors.primary : colors.text },
                            active && styles.repeatLabelActive,
                          ]}
                          numberOfLines={1}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={[styles.footer, { borderTopColor: colors.divider }]}>
              <Button
                title="Отмена"
                variant="outline"
                onPress={onClose}
                style={styles.footerButton}
              />
              <Button
                title={editing ? 'Сохранить' : 'Создать'}
                variant="primary"
                onPress={handleSave}
                loading={saving}
                style={styles.footerButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>

        <DateTimePickerSheet
          visible={showDatePicker}
          mode="date"
          value={dateValue}
          onClose={() => setShowDatePicker(false)}
          onConfirm={selected => setDate(dateUtils.getDayKey(selected))}
        />

        <DateTimePickerSheet
          visible={showTimePicker}
          mode="time"
          value={timeValue}
          onClose={() => setShowTimePicker(false)}
          onConfirm={selected => setTime(dateUtils.formatTime(selected))}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  keyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.lg,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  typeIcon: {
    fontSize: FontSize.lg,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: FontWeight.medium,
  },
  typeLabelActive: {
    fontWeight: FontWeight.bold,
  },
  voiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  voiceIcon: {
    fontSize: FontSize.md,
  },
  voiceLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  hint: {
    fontSize: FontSize.xs,
    fontStyle: 'italic',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  pickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 60,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  pickerIcon: {
    fontSize: FontSize.lg,
  },
  pickerText: {
    flex: 1,
    gap: 1,
  },
  pickerLabel: {
    fontSize: 11,
    fontWeight: FontWeight.medium,
  },
  pickerValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  repeatRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  repeatButton: {
    flexBasis: '47%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  repeatLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  repeatLabelActive: {
    fontWeight: FontWeight.bold,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  footerButton: {
    flex: 1,
  },
});
