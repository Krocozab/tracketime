import React from 'react';
import { View, TouchableOpacity, ViewStyle } from 'react-native';
import { Spacing, BorderRadius } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevation?: number;
  onPress?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  padding = 'md',
  elevation = 1,
  onPress,
  ...props
}) => {
  const { colors } = useTheme();

  const paddingStyles: Record<string, ViewStyle> = {
    none: {},
    sm: { padding: Spacing.sm },
    md: { padding: Spacing.md },
    lg: { padding: Spacing.lg },
  };

  const baseStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation,
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[baseStyle, paddingStyles[padding], style]}
        activeOpacity={0.9}
        onPress={onPress}
        {...props}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[baseStyle, paddingStyles[padding], style]} {...props}>
      {children}
    </View>
  );
};
