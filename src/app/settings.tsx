import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { useSettings } from '@/hooks/useSettings';
import { storage } from '@/utils/storage';
import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors, themeMode, toggleTheme, setTheme } = useTheme();
  const { settings, loading, updateSettings } = useSettings();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleThemeChange = async (theme: 'light' | 'dark' | 'system') => {
    await setTheme(theme);
  };

  const handleClearData = async () => {
    await storage.clearAll();
    Alert.alert('Готово', 'Все данные удалены');
  };

  if (loading) {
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
        title="Настройки"
        leftAction={
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Notifications Section */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              🔔 Уведомления
            </Text>
          </View>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[
                styles.settingLabel,
                { color: colors.text }
              ]}>
                Push-уведомления
              </Text>
              <Text style={[
                styles.settingDescription,
                { color: colors.textSecondary }
              ]}>
                Получать напоминания о задачах и ежедневный отчет
              </Text>
            </View>
            <Switch
              value={settings.notificationsEnabled}
              onValueChange={value => updateSettings({ notificationsEnabled: value })}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={settings.notificationsEnabled ? colors.primary : colors.textMuted}
            />
          </View>

          {settings.notificationsEnabled && (
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[
                  styles.settingLabel,
                  { color: colors.text }
                ]}>
                  Ежедневное напоминание
                </Text>
                <Text style={[
                  styles.settingDescription,
                  { color: colors.textSecondary }
                ]}>
                  Время утреннего напоминания о планах на день
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.timeButton,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }
                ]}
                onPress={() => {}}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.timeButtonText,
                  { color: colors.text }
                ]}>
                  {settings.dailyReminderTime}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Card>

        {/* Appearance Section */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              🎨 Внешний вид
            </Text>
          </View>

          <View style={styles.themeOptions}>
            {(['light', 'dark', 'system'] as const).map(theme => (
              <TouchableOpacity
                key={theme}
                style={[
                  styles.themeOption,
                  themeMode === theme && styles.themeOptionActive,
                  { borderColor: themeMode === theme ? colors.primary : colors.border }
                ]}
                onPress={() => handleThemeChange(theme)}
                activeOpacity={0.8}
              >
                <View style={[
                  styles.themeIcon,
                  { backgroundColor: theme === 'light' ? colors.warningLight : theme === 'dark' ? colors.primaryLight : colors.successLight }
                ]}>
                  <Text style={{ fontSize: FontSize.lg }}>
                    {theme === 'light' ? '☀️' : theme === 'dark' ? '🌙' : '📱'}
                  </Text>
                </View>
                <Text style={[
                  styles.themeLabel,
                  { color: themeMode === theme ? colors.primary : colors.text }
                ]}>
                  {theme === 'light' ? 'Светлая' : theme === 'dark' ? 'Тёмная' : 'Системная'}
                </Text>
                {themeMode === theme && (
                  <View style={styles.checkmark}>
                    <Text style={{ color: colors.primary, fontSize: FontSize.md, fontWeight: FontWeight.bold }}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Data Section */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              💾 Данные
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.dangerButton,
              { backgroundColor: colors.errorLight, borderColor: colors.error }
            ]}
            onPress={() => setShowClearConfirm(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.dangerIcon}>🗑️</Text>
            <View style={styles.dangerTextContainer}>
              <Text style={[
                styles.dangerLabel,
                { color: colors.error }
              ]}>
                Очистить все данные
              </Text>
              <Text style={[
                styles.dangerDescription,
                { color: colors.textMuted }
              ]}>
                Удалить все задачи, привычки и настройки (нельзя отменить)
              </Text>
            </View>
          </TouchableOpacity>
        </Card>

        {/* About Section */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={[
              styles.sectionTitle,
              { color: colors.text }
            ]}>
              ℹ️ О приложении
            </Text>
          </View>

          <View style={styles.aboutInfo}>
            <Text style={[
              styles.aboutLabel,
              { color: colors.textSecondary }
            ]}>
              Версия 1.0.0
            </Text>
            <Text style={[
              styles.aboutLabel,
              { color: colors.textSecondary }
            ]}>
              Трекер привычек и задач
            </Text>
            <Text style={[
              styles.aboutLabel,
              { color: colors.textSecondary }
            ]}>
              Данные хранятся локально на устройстве
            </Text>
          </View>
        </Card>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {showClearConfirm && (
        <View style={styles.modalOverlay}>
          <View style={[
            styles.confirmModal,
            { backgroundColor: colors.surface }
          ]}>
            <Text style={[
              styles.confirmTitle,
              { color: colors.text }
            ]}>
              Удалить все данные?
            </Text>
            <Text style={[
              styles.confirmMessage,
              { color: colors.textSecondary }
            ]}>
              Это действие удалит все ваши задачи, привычки, историю и настройки. Отменить это действие будет невозможно.
            </Text>
            <View style={styles.confirmButtons}>
              <Button
                title="Отмена"
                variant="outline"
                onPress={() => setShowClearConfirm(false)}
                style={styles.confirmCancel}
              />
              <Button
                title="Удалить всё"
                variant="danger"
                onPress={async () => {
                  await handleClearData();
                  setShowClearConfirm(false);
                }}
                style={styles.confirmDelete}
              />
            </View>
          </View>
        </View>
      )}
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
    gap: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backIcon: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.light.text,
  },
  sectionCard: {
    padding: 0,
  },
  sectionHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.light.divider,
  },
  settingInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  settingLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  settingDescription: {
    fontSize: FontSize.sm,
  },
  timeButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    minWidth: 80,
    alignItems: 'center',
  },
  timeButtonText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  themeOptions: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
  },
  themeOptionActive: {
    backgroundColor: Colors.light.primaryLight,
  },
  themeIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  checkmark: {
    marginLeft: Spacing.xs,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  dangerIcon: {
    fontSize: FontSize.lg,
  },
  dangerTextContainer: {
    flex: 1,
    gap: Spacing.xs,
  },
  dangerLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  dangerDescription: {
    fontSize: FontSize.sm,
  },
  aboutInfo: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.xs,
  },
  aboutLabel: {
    fontSize: FontSize.sm,
  },
  bottomSpacer: {
    height: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.light.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
  },
  confirmModal: {
    width: '100%',
    maxWidth: 320,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  confirmTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    textAlign: 'center',
  },
  confirmMessage: {
    fontSize: FontSize.md,
    textAlign: 'center',
    lineHeight: 24,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  confirmCancel: {
    flex: 1,
  },
  confirmDelete: {
    flex: 1,
  },
});