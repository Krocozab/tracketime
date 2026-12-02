import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Task, TaskType } from '@/types/task';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Button } from './Button';
import { Input } from './Input';
import { Card } from './Card';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { dateUtils, parseISO } from '@/utils/date';

interface TaskModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (task: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>) => void;
  initialTask?: Task | null;
  editing?: boolean;
}

const TASK_TYPES: { value: TaskType; label: string; icon: string; color: string }[] = [
  { value: 'habit', label: 'Привычка', icon: '🌱', color: '#10B981' },
  { value: 'task', label: 'Задача', icon: '📋', color: '#2563EB' },
  { value: 'reminder', label: 'Напоминание', icon: '⏰', color: '#F59E0B' },
];

const REPEAT_OPTIONS = [
  { value: undefined, label: 'Не повторять' },
  { value: 'daily', label: 'Ежедневно' },
  { value: 'weekly', label: 'Еженедельно' },
  { value: 'monthly', label: 'Ежемесячно' },
];

export const TaskModal: React.FC<TaskModalProps> = ({
  visible,
  onClose,
  onSave,
  initialTask = null,
  editing = false,
}) => {
  const { colors } = useTheme();
  const { isListening, transcript, error, startListening, stopListening, clearTranscript } = useSpeechRecognition();

  const [title, setTitle] = useState(() => initialTask?.title || '');
  const [description, setDescription] = useState(() => initialTask?.description || '');
  const [type, setType] = useState<TaskType>(() => initialTask?.type || 'task');
  const [date, setDate] = useState(() => initialTask ? dateUtils.getDayKey(initialTask.scheduledFor) : dateUtils.getDayKey(new Date()));
  const [time, setTime] = useState(() => initialTask?.reminderTime || '09:00');
  const [repeat, setRepeat] = useState<Task['repeat']>(() => initialTask?.repeat);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Reset form when initialTask or editing changes
  useEffect(() => {
    let mounted = true;
    if (initialTask) {
      if (mounted) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTitle(initialTask.title);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDescription(initialTask.description || '');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setType(initialTask.type);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDate(dateUtils.getDayKey(initialTask.scheduledFor));
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTime(initialTask.reminderTime || '09:00');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRepeat(initialTask.repeat);
      }
    } else {
      if (mounted) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTitle('');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDescription('');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setType('task');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDate(dateUtils.getDayKey(new Date()));
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTime('09:00');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRepeat(undefined);
      }
    }
    return () => { mounted = false; };
  }, [initialTask, editing]);

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Ошибка', 'Введите название задачи');
      return;
    }

    const scheduledFor = dateUtils.combineDateAndTime(
      parseISO(date),
      time
    );

    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      type,
      scheduledFor: scheduledFor.toISOString(),
      repeat,
      reminderTime: type === 'reminder' ? time : undefined,
    });
    onClose();
  };

  const handleVoiceInput = async () => {
    if (isListening) {
      await stopListening();
      if (transcript) {
        setTitle(prev => prev + (prev ? ' ' : '') + transcript);
        clearTranscript();
      }
    } else {
      await startListening();
    }
  };

  if (!visible) return null;

  return (
    <KeyboardAvoidingView
      style={styles.modalContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={[
        styles.modal,
        { backgroundColor: colors.surface }
      ]}>
        <View style={styles.modalHeader}>
          <Text style={[
            styles.modalTitle,
            { color: colors.text }
          ]}>
            {editing ? 'Редактировать' : 'Новая задача'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton} activeOpacity={0.7}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              Тип задачи
            </Text>
            <View style={styles.typeSelector}>
              {TASK_TYPES.map(t => (
                <TouchableOpacity
                  key={t.value}
                  style={[
                    styles.typeButton,
                    type === t.value && { borderColor: t.color, backgroundColor: t.color + '20' },
                  ]}
                  onPress={() => setType(t.value)}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: FontSize.xl }}>{t.icon}</Text>
                  <Text style={[
                    styles.typeButtonLabel,
                    type === t.value ? { color: t.color, fontWeight: FontWeight.bold } : { color: colors.textSecondary }
                  ]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Input
              label="Название"
              placeholder="Например: Утренняя пробежка"
              value={title}
              onChangeText={setTitle}
              leftIcon={<Text style={styles.inputIcon}>📝</Text>}
              rightIcon={
                <TouchableOpacity onPress={handleVoiceInput} activeOpacity={0.7}>
                  <Text style={[
                    styles.micButton,
                    isListening && { backgroundColor: colors.error + '20' }
                  ]}>
                    {isListening ? '🔴' : '🎤'}
                  </Text>
                </TouchableOpacity>
              }
              autoFocus={!editing}
            />
            {isListening && (
              <Text style={[
                styles.listeningText,
                { color: colors.primary }
              ]}>
                Слушаю... «{transcript}»
              </Text>
            )}
            {error && (
              <Text style={[
                styles.errorText,
                { color: colors.error }
              ]}>
                {error}
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Input
              label="Описание (необязательно)"
              placeholder="Детали задачи..."
              value={description}
              onChangeText={setDescription}
              leftIcon={<Text style={styles.inputIcon}>📄</Text>}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.section}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              Дата и время
            </Text>
            <View style={styles.datetimeRow}>
              <TouchableOpacity
                style={[
                  styles.datetimeButton,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }
                ]}
                onPress={() => setShowDatePicker(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.datetimeIcon}>📅</Text>
                <View>
                  <Text style={[
                    styles.datetimeLabel,
                    { color: colors.textMuted }
                  ]}>
                    Дата
                  </Text>
                  <Text style={[
                    styles.datetimeValue,
                    { color: colors.text }
                  ]}>
                    {dateUtils.formatDate(date, 'd MMMM yyyy')}
                  </Text>
                </View>
              </TouchableOpacity>
              {(type === 'reminder' || type === 'task') && (
                <TouchableOpacity
                  style={[
                    styles.datetimeButton,
                    { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }
                  ]}
                  onPress={() => setShowTimePicker(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.datetimeIcon}>🕐</Text>
                  <View>
                    <Text style={[
                      styles.datetimeLabel,
                      { color: colors.textMuted }
                    ]}>
                      Время
                    </Text>
                    <Text style={[
                      styles.datetimeValue,
                      { color: colors.text }
                    ]}>
                      {time}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              Повторение
            </Text>
            <View style={styles.repeatSelector}>
              {REPEAT_OPTIONS.map(opt => (
                <TouchableOpacity
                  key={opt.value || 'none'}
                  style={[
                    styles.repeatButton,
                    repeat === opt.value && { borderColor: colors.primary, backgroundColor: colors.primaryLight },
                  ]}
                  onPress={() => setRepeat(opt.value as Task['repeat'])}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.repeatButtonLabel,
                    repeat === opt.value ? { color: colors.primary, fontWeight: FontWeight.bold } : { color: colors.text }
                  ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={[
          styles.modalFooter,
          { borderTopColor: colors.divider }
        ]}>
          <Button
            title="Отмена"
            variant="outline"
            onPress={onClose}
            style={styles.cancelButton}
          />
          <Button
            title={editing ? 'Сохранить' : 'Создать'}
            variant="primary"
            onPress={handleSave}
            style={styles.saveButton}
          />
        </View>
      </View>

      {showDatePicker && (
        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onConfirm={d => setDate(dateUtils.getDayKey(d))}
          initialDate={parseISO(date)}
        />
      )}

      {showTimePicker && (
        <TimePickerModal
          visible={showTimePicker}
          onClose={() => setShowTimePicker(false)}
          onConfirm={t => setTime(t)}
          initialTime={time}
        />
      )}
    </KeyboardAvoidingView>
  );
};

interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  initialDate: Date;
}

const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  onClose,
  onConfirm,
  initialDate,
}) => {
  const { colors } = useTheme();
  const [selectedDate, setSelectedDate] = useState(initialDate);

  if (!visible) return null;

  return (
    <View style={styles.pickerOverlay} onTouchEnd={onClose}>
      <View style={[
        styles.pickerModal,
        { backgroundColor: colors.surface }
      ]} onTouchEnd={e => e.stopPropagation()}>
        <View style={styles.pickerHeader}>
          <Text style={[
            styles.pickerTitle,
            { color: colors.text }
          ]}>
            Выберите дату
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.pickerClose} activeOpacity={0.7}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.pickerContent}>
          <View style={styles.datePicker}>
            <Text style={{ color: colors.text, textAlign: 'center', padding: Spacing.lg }}>
              Календарь (используйте нативный пикер в продакшене)
            </Text>
          </View>
        </View>
        <View style={styles.pickerFooter}>
          <Button title="Отмена" variant="outline" onPress={onClose} style={styles.pickerCancel} />
          <Button title="Готово" variant="primary" onPress={() => { onConfirm(selectedDate); onClose(); }} style={styles.pickerConfirm} />
        </View>
      </View>
    </View>
  );
};

interface TimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (time: string) => void;
  initialTime: string;
}

const TimePickerModal: React.FC<TimePickerModalProps> = ({
  visible,
  onClose,
  onConfirm,
  initialTime,
}) => {
  const { colors } = useTheme();
  const [selectedTime, setSelectedTime] = useState(initialTime);

  if (!visible) return null;

  return (
    <View style={styles.pickerOverlay} onTouchEnd={onClose}>
      <View style={[
        styles.pickerModal,
        { backgroundColor: colors.surface }
      ]} onTouchEnd={e => e.stopPropagation()}>
        <View style={styles.pickerHeader}>
          <Text style={[
            styles.pickerTitle,
            { color: colors.text }
          ]}>
            Выберите время
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.pickerClose} activeOpacity={0.7}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.pickerContent}>
          <View style={styles.timePicker}>
            <Text style={{ color: colors.text, textAlign: 'center', padding: Spacing.lg, fontSize: FontSize.xxxl, fontWeight: FontWeight.bold }}>
              {selectedTime}
            </Text>
          </View>
        </View>
        <View style={styles.pickerFooter}>
          <Button title="Отмена" variant="outline" onPress={onClose} style={styles.pickerCancel} />
          <Button title="Готово" variant="primary" onPress={() => { onConfirm(selectedTime); onClose(); }} style={styles.pickerConfirm} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.light.overlay,
  },
  modal: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingBottom: Spacing.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.divider,
  },
  modalTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  closeIcon: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.light.textMuted,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.light.textSecondary,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    gap: Spacing.xs,
  },
  typeButtonLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  inputIcon: {
    fontSize: FontSize.md,
  },
  micButton: {
    fontSize: FontSize.md,
    padding: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.light.primaryLight,
  },
  listeningText: {
    fontSize: FontSize.xs,
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: FontSize.xs,
  },
  datetimeRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  datetimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  datetimeIcon: {
    fontSize: FontSize.lg,
  },
  datetimeLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  datetimeValue: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  repeatSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  repeatButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
  },
  repeatButtonLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'flex-end',
  },
  pickerModal: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingBottom: Spacing.lg,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.divider,
  },
  pickerTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  pickerClose: {
    padding: Spacing.xs,
  },
  pickerContent: {
    padding: Spacing.md,
  },
  datePicker: {
    minHeight: 200,
  },
  timePicker: {
    minHeight: 100,
  },
  pickerFooter: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.divider,
  },
  pickerCancel: {
    flex: 1,
  },
  pickerConfirm: {
    flex: 1,
  },
});