import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Card } from './Card';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  trend?: { value: number; label: string };
}

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon,
  color,
  trend,
}) => {
  const { colors } = useTheme();

  return (
    <Card style={styles.card}>
      <View style={styles.content}>
        <View style={[
          styles.iconWrapper,
          { backgroundColor: color + '20' }
        ]}>
          <Text style={{ fontSize: FontSize.xl }}>{icon}</Text>
        </View>
        <View style={styles.textContent}>
          <Text style={[
            styles.value,
            { color: colors.text }
          ]}>
            {value}
          </Text>
          <Text style={[
            styles.label,
            { color: colors.textSecondary }
          ]}>
            {label}
          </Text>
        </View>
      </View>
      {trend && (
        <View style={styles.trend}>
          <Text style={[
            styles.trendValue,
            { color: trend.value >= 0 ? colors.success : colors.error }
          ]}>
            {trend.value >= 0 ? '+' : ''}{trend.value}%
          </Text>
          <Text style={[
            styles.trendLabel,
            { color: colors.textMuted }
          ]}>
            {trend.label}
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: {
    flex: 1,
  },
  value: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    lineHeight: 30,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.light.divider,
  },
  trendValue: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  trendLabel: {
    fontSize: FontSize.xs,
  },
});