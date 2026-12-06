import React from 'react';
import { View, Text, StyleSheet, DimensionValue } from 'react-native';
import { Spacing, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Card } from './Card';

interface ProgressCardProps {
  total: number;
  completed: number;
  pending: number;
  rate: number;
}

export const ProgressCard: React.FC<ProgressCardProps> = ({ total, completed, pending, rate }) => {
  const { colors } = useTheme();
  const hasTasks = total > 0;
  const safeRate = Math.min(100, Math.max(0, rate));
  const fillWidth = `${safeRate}%` as DimensionValue;

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.textColumn}>
          <Text style={[styles.eyebrow, { color: colors.textSecondary }]}>Прогресс</Text>
          <Text style={[styles.headline, { color: colors.text }]}>
            {hasTasks ? `${completed} из ${total}` : 'Пока пусто'}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={1}>
            {!hasTasks
              ? 'Добавьте первую задачу'
              : pending === 0
                ? 'Всё выполнено! 🎉'
                : `Осталось ${pending}`}
          </Text>
        </View>

        <View style={[styles.ring, { borderColor: hasTasks ? colors.primary : colors.border }]}>
          <Text style={[styles.ringText, { color: hasTasks ? colors.primary : colors.textMuted }]}>
            {safeRate}%
          </Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
        <View style={[styles.fill, { width: fillWidth, backgroundColor: colors.primary }]} />
      </View>

      <View style={styles.metrics}>
        <Metric icon="📋" value={total} label="Всего" color={colors.primary} />
        <View style={[styles.divider, { backgroundColor: colors.divider }]} />
        <Metric icon="✅" value={completed} label="Готово" color={colors.success} />
        <View style={[styles.divider, { backgroundColor: colors.divider }]} />
        <Metric icon="⏳" value={pending} label="Осталось" color={colors.warning} />
      </View>
    </Card>
  );
};

const Metric: React.FC<{ icon: string; value: number; label: string; color: string }> = ({
  icon,
  value,
  label,
  color,
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.metric}>
      <Text style={styles.metricIcon}>{icon}</Text>
      <Text style={[styles.metricValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.textMuted }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.metricDot, { backgroundColor: color }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  textColumn: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headline: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    lineHeight: 30,
  },
  sub: {
    fontSize: FontSize.sm,
  },
  ring: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  metrics: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'transparent',
    paddingTop: Spacing.xs,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  metricIcon: {
    fontSize: 14,
  },
  metricValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  metricLabel: {
    fontSize: 11,
  },
  metricDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
});
