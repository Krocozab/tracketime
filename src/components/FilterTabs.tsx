import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { FilterType } from '@/types/task';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

interface FilterTabsProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  counts: Record<FilterType, number>;
}

const FILTERS: { key: FilterType; label: string; icon: string }[] = [
  { key: 'all', label: 'Все', icon: '📋' },
  { key: 'active', label: 'Активные', icon: '⏳' },
  { key: 'completed', label: 'Выполненные', icon: '✅' },
];

export const FilterTabs: React.FC<FilterTabsProps> = ({
  activeFilter,
  onFilterChange,
  counts,
}) => {
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {FILTERS.map(filter => {
        const isActive = activeFilter === filter.key;
        const count = counts[filter.key] || 0;
        
        return (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.tab,
              isActive && styles.tabActive,
              { backgroundColor: isActive ? colors.primary : colors.surfaceSecondary },
            ]}
            onPress={() => onFilterChange(filter.key)}
            activeOpacity={0.8}
          >
            <View style={styles.tabContent}>
              <Text style={[
                styles.tabIcon,
                { color: isActive ? '#FFFFFF' : colors.text }
              ]}>
                {filter.icon}
              </Text>
              <Text style={[
                styles.tabLabel,
                { color: isActive ? '#FFFFFF' : colors.text }
              ]}>
                {filter.label}
              </Text>
              {count > 0 && (
                <View style={[
                  styles.badge,
                  { backgroundColor: isActive ? 'rgba(255,255,255,0.3)' : colors.primaryLight }
                ]}>
                  <Text style={[
                    styles.badgeText,
                    { color: isActive ? '#FFFFFF' : colors.primary }
                  ]}>
                    {count}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.light.border,
    minWidth: 80,
    justifyContent: 'center',
  },
  tabActive: {
    borderColor: Colors.light.primary,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  tabIcon: {
    fontSize: FontSize.md,
  },
  tabLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    minWidth: 20,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
});