import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { useSettings } from '@/hooks/useSettings';
import { useApp, ThemeSetting } from '@/context/AppContext';
import { notifications } from '@/utils/notifications';
import { dateUtils } from '@/utils/date';
import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DateTimePickerSheet } from '@/components/DateTimePickerSheet';

const THEME_OPTIONS: { value: ThemeSetting; label: string; description: string; icon: string }[] = [
  { value: 'light', label: 'Светлая', description: 'Всегда светлое оформление', icon: '☀️' },
  { value: 'dark', label: 'Тёмная', description: 'Всегда тёмное оформление', icon: '🌙' },
  { value: 'system', label: 'Как в системе', description: 'Следовать настройкам телефона', icon: '📱' },
];

type PermissionState = 'granted' | 'denied' | 'undetermined';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, themeSetting, setTheme } = useTheme();
  const { settings, loading, updateSettings } = useSettings();
  const { clearAllData } = useApp();

  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [permission, setPermission] = useState<PermissionState>('undetermined');

  const refreshPermission = useCallback(async () => {
    const status = await notifications.getPermissionStatus();
    setPermission(status);
    return status;
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshPermission();
    }, [refreshPermission])
  );

  const reminderTimeValue = useMemo(
    () => dateUtils.combineDateAndTime(new Date(), settings.dailyReminderTime),
    [settings.dailyReminderTime]
  );

  const handleNotificationsToggle = async (value: boolean) => {
    await updateSettings({ notificationsEnabled: value });
    const status = await refreshPermission();
    if (value && status !== 'granted') {
      Alert.alert(
        'Разрешите уведомления',
        'Android запросит разрешение. Если окно не появилось — включите уведомления для TrackTime в настройках телефона.'
      );
    }
  };

  const handleRequestPermission = async () => {
    const granted = await notifications.ensurePermissions();
    await refreshPermission();
    if (!granted) {
      Alert.alert(
        'Нет разрешения',
        'Откройте «Настройки телефона → Приложения → TrackTime → Уведомления» и разрешите их.'
      );
    }
  };

  const handleTestNotification = async () => {
    const ok = await notifications.sendTestNotification();
    if (ok) {
      Alert.alert('Готово', 'Уведомление придёт через пару секунд. Сверните приложение, чтобы увидеть его.');
    } else {
      Alert.alert('Не удалось', 'Разрешите уведомления для приложения в настройках Android.');
      await refreshPermission();
    }
  };

  const handleClearData = async () => {
    setShowClearConfirm(false);
    await clearAllData();
    Alert.alert('Готово', 'Все задачи и настройки удалены');
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Загрузка...</Text>
      </View>
    );
  }

  const needsPermission = settings.notificationsEnabled && permission !== 'granted';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Настройки" showBack onBackPress={() => router.back()} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + Spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Card padding="none" style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🔔 Уведомления</Text>

          <View style={[styles.row, { borderTopColor: colors.divider }]}>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>Напоминания</Text>
              <Text style={[styles.rowDescription, { color: colors.textSecondary }]}>
                Задачи, привычки и ежедневный отчёт
              </Text>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={handleNotificationsToggle}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={colors.border}
            />
          </View>

          {settings.notificationsEnabled ? (
            <TouchableOpacity
              style={[styles.row, { borderTopColor: colors.divider }]}
              onPress={() => setShowTimePicker(true)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Изменить время ежедневного напоминания"
            >
              <View style={styles.rowInfo}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>Ежедневное напоминание</Text>
                <Text style={[styles.rowDescription, { color: colors.textSecondary }]}>
                  Утреннее напоминание о планах
                </Text>
              </View>
              <View style={[styles.timePill, { backgroundColor: colors.surfaceSecondary }]}>
                <Text style={[styles.timeText, { color: colors.text }]}>{settings.dailyReminderTime}</Text>
                <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {needsPermission ? (
            <View style={[styles.warning, { borderTopColor: colors.divider }]}>
              <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                {permission === 'denied'
                  ? 'Уведомления запрещены в настройках Android — напоминания не придут.'
                  : 'Разрешите уведомления, чтобы получать напоминания.'}
              </Text>
              <Button title="Разрешить" variant="outline" size="sm" onPress={handleRequestPermission} />
            </View>
          ) : null}

          {settings.notificationsEnabled && permission === 'granted' ? (
            <View style={[styles.testRow, { borderTopColor: colors.divider }]}>
              <Button
                title="Проверить уведомление"
                variant="ghost"
                size="sm"
                onPress={handleTestNotification}
              />
            </View>
          ) : null}
        </Card>

        <Card padding="none" style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🎨 Внешний вид</Text>
          {THEME_OPTIONS.map(option => {
            const active = themeSetting === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.row, { borderTopColor: colors.divider }]}
                onPress={() => setTheme(option.value)}
                activeOpacity={0.7}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <View
                  style={[
                    styles.themeIcon,
                    { backgroundColor: active ? `${colors.primary}1F` : colors.surfaceSecondary },
                  ]}
                >
                  <Text style={styles.themeEmoji}>{option.icon}</Text>
                </View>
                <View style={styles.rowInfo}>
                  <Text
                    style={[
                      styles.rowLabel,
                      { color: active ? colors.primary : colors.text },
                      active && styles.rowLabelActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text style={[styles.rowDescription, { color: colors.textSecondary }]}>
                    {option.description}
                  </Text>
                </View>
                {active ? <Text style={[styles.check, { color: colors.primary }]}>✓</Text> : null}
              </TouchableOpacity>
            );
          })}
        </Card>

        <Card padding="none" style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>💾 Данные</Text>
          <TouchableOpacity
            style={[styles.row, styles.dangerRow, { borderTopColor: colors.divider }]}
            onPress={() => setShowClearConfirm(true)}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={[styles.themeIcon, { backgroundColor: colors.errorLight }]}>
              <Text style={styles.themeEmoji}>🗑️</Text>
            </View>
            <View style={styles.rowInfo}>
              <Text style={[styles.rowLabel, { color: colors.error }]}>Очистить все данные</Text>
              <Text style={[styles.rowDescription, { color: colors.textSecondary }]}>
                Удалить задачи, историю и настройки
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        <Card padding="none" style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>ℹ️ О приложении</Text>
          <View style={styles.about}>
            <Text style={[styles.aboutLine, { color: colors.textSecondary }]}>
              TrackTime · версия {Constants.expoConfig?.version ?? '1.1.0'}
            </Text>
            <Text style={[styles.aboutLine, { color: colors.textSecondary }]}>
              Трекер привычек и задач
            </Text>
            <Text style={[styles.aboutLine, { color: colors.textSecondary }]}>
              Данные хранятся только на этом устройстве
            </Text>
          </View>
        </Card>
      </ScrollView>

      <DateTimePickerSheet
        visible={showTimePicker}
        mode="time"
        value={reminderTimeValue}
        onClose={() => setShowTimePicker(false)}
        onConfirm={selected => updateSettings({ dailyReminderTime: dateUtils.formatTime(selected) })}
      />

      <ConfirmDialog
        visible={showClearConfirm}
        title="Удалить все данные?"
        message="Все задачи, привычки, история и настройки будут удалены. Отменить это действие нельзя."
        confirmLabel="Удалить всё"
        destructive
        onCancel={() => setShowClearConfirm(false)}
        onConfirm={handleClearData}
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
    padding: Spacing.md,
    gap: Spacing.md,
  },
  section: {
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  rowLabelActive: {
    fontWeight: FontWeight.bold,
  },
  rowDescription: {
    fontSize: FontSize.xs,
    lineHeight: 17,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  timeText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  chevron: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  warning: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'flex-start',
  },
  warningText: {
    fontSize: FontSize.xs,
    lineHeight: 18,
  },
  testRow: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'flex-start',
  },
  themeIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeEmoji: {
    fontSize: FontSize.lg,
  },
  check: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  dangerRow: {
    paddingVertical: Spacing.md,
  },
  about: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  aboutLine: {
    fontSize: FontSize.sm,
  },
});
