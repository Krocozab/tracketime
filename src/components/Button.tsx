import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

interface ButtonProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  style?: any;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  onPress,
  disabled,
  style,
}) => {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const baseStyles = {
    borderRadius: BorderRadius.md,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: Spacing.sm,
    width: fullWidth ? '100%' : undefined,
  };

  const sizeStyles: Record<string, any> = {
    sm: { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md },
    md: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg },
    lg: { paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl },
  };

  const variantStyles: Record<string, { container: any; text: any }> = {
    primary: {
      container: { backgroundColor: colors.primary },
      text: { color: '#FFFFFF' },
    },
    secondary: {
      container: { backgroundColor: colors.secondary },
      text: { color: '#FFFFFF' },
    },
    outline: {
      container: { backgroundColor: 'transparent', borderWidth: 2, borderColor: colors.primary },
      text: { color: colors.primary },
    },
    ghost: {
      container: { backgroundColor: 'transparent' },
      text: { color: colors.primary },
    },
    danger: {
      container: { backgroundColor: colors.error },
      text: { color: '#FFFFFF' },
    },
  };

  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <TouchableOpacity
      style={[
        baseStyles,
        variantStyle.container,
        sizeStyle,
        isDisabled && { opacity: 0.5 },
        style,
      ]}
      disabled={isDisabled}
      activeOpacity={0.8}
      onPress={onPress}
    >
      {loading ? (
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: 2,
            borderColor: variant === 'outline' || variant === 'ghost' ? colors.primary : '#FFFFFF',
            borderTopColor: 'transparent',
          }}
        />
      ) : (
        <Text
          style={[
            { fontWeight: FontWeight.semibold },
            variantStyle.text,
            { fontSize: size === 'sm' ? FontSize.sm : size === 'lg' ? FontSize.lg : FontSize.md },
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
};