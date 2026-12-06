import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { FilterType } from '@/types/task';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

interface FilterTabsProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  counts: Record<FilterType, number>;
}

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'active', label: 'Активные' },
  { key: 'completed', label: 'Готово' },
];

export const FilterTabs: React.FC<FilterTabsProps> = ({
  activeFilter,
  onFilterChange,
  counts,
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceSecondary }]}>
      {FILTERS.map(filter => {
        const isActive = activeFilter === filter.key;
        const count = counts[filter.key] || 0;

        return (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.tab,
              isActive && { backgroundColor: colors.surface },
            ]}
            onPress={() => onFilterChange(filter.key)}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text
              style={[
                styles.label,
                { color: isActive ? colors.text : colors.textSecondary },
                isActive && styles.labelActive,
              ]}
              numberOfLines={1}
            >
              {filter.label}
            </Text>
            {count > 0 ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: isActive ? colors.primary : colors.border },
                ]}
              >
                <Text style={[styles.badgeText, { color: isActive ? '#FFFFFF' : colors.textSecondary }]}>
                  {count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: BorderRadius.md + 2,
    gap: 2,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 40,
    paddingHorizontal: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  labelActive: {
    fontWeight: FontWeight.bold,
  },
  badge: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: FontWeight.bold,
  },
});
