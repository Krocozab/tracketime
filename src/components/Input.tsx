import React from 'react';
import { TextInput, View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';

interface InputProps extends React.ComponentPropsWithoutRef<typeof TextInput> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: any;
}

export const Input = React.forwardRef<any, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      containerStyle,
      style,
      ...props
    },
    ref
  ) => {
    const { colors } = useTheme();
    const hasError = !!error;

    const borderColor = hasError ? colors.error : colors.border;

    const inputStyle = [
      {
        flex: 1,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
        minHeight: 48,
        color: colors.text,
        fontSize: FontSize.md,
      },
      style,
    ];

    return (
      <View style={[{ gap: Spacing.xs, width: '100%' }, containerStyle]}>
        {label && (
          <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: colors.textSecondary }}>
            {label}
          </Text>
        )}
        <View style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor,
            borderRadius: BorderRadius.md,
            backgroundColor: colors.surface,
          }
        ]}>
          {leftIcon && (
            <View style={{ paddingHorizontal: Spacing.md }}>
              {leftIcon}
            </View>
          )}
          <TextInput
            ref={ref}
            style={inputStyle}
            selectionColor={colors.primary}
            {...props}
          />
          {rightIcon && (
            <View style={{ paddingHorizontal: Spacing.md }}>
              {rightIcon}
            </View>
          )}
        </View>
        {error && <Text style={{ fontSize: FontSize.xs, color: colors.error }}>{error}</Text>}
        {helperText && !error && <Text style={{ fontSize: FontSize.xs, color: colors.textMuted }}>{helperText}</Text>}
      </View>
    )
  }
);

Input.displayName = 'Input';