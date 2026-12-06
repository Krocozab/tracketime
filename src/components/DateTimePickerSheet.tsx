import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Button } from './Button';

interface DateTimePickerSheetProps {
  visible: boolean;
  mode: 'date' | 'time';
  value: Date;
  onClose: () => void;
  onConfirm: (date: Date) => void;
  minimumDate?: Date;
}

type PickerBodyProps = Omit<DateTimePickerSheetProps, 'visible'>;

/**
 * Native date / time picker.
 * Android: the OS dialog is shown and closes itself.
 * iOS: rendered inside a small sheet with a "Готово" button.
 */
export const DateTimePickerSheet: React.FC<DateTimePickerSheetProps> = ({ visible, ...rest }) => {
  if (!visible) return null;

  if (Platform.OS === 'android') {
    return <AndroidPicker {...rest} />;
  }

  return <IosPicker {...rest} />;
};

const AndroidPicker: React.FC<PickerBodyProps> = ({ mode, value, onClose, onConfirm, minimumDate }) => {
  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    onClose();
    if (event.type === 'set' && selected) {
      onConfirm(selected);
    }
  };

  return (
    <DateTimePicker
      value={value}
      mode={mode}
      display="default"
      is24Hour
      minimumDate={minimumDate}
      onChange={handleChange}
    />
  );
};

const IosPicker: React.FC<PickerBodyProps> = ({ mode, value, onClose, onConfirm, minimumDate }) => {
  const { colors, isDark } = useTheme();
  const [temp, setTemp] = useState(value);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.text }]}>
            {mode === 'date' ? 'Выберите дату' : 'Выберите время'}
          </Text>
          <DateTimePicker
            value={temp}
            mode={mode}
            display="spinner"
            is24Hour
            minimumDate={minimumDate}
            onChange={(_event, selected) => selected && setTemp(selected)}
            themeVariant={isDark ? 'dark' : 'light'}
          />
          <Button title="Готово" variant="primary" onPress={() => onConfirm(temp)} style={styles.button} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    textAlign: 'center',
  },
  button: {
    marginTop: Spacing.sm,
  },
});
