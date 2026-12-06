import React from 'react';
import { TextInput, View, Text } from 'react-native';
import { Spacing, BorderRadius, FontSize, FontWeight } from '@/constants/colors';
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
  ({ label, error, helperText, leftIcon, rightIcon, containerStyle, style, ...props }, ref) => {
    const { colors } = useTheme();
    const hasError = !!error;
    const isMultiline = !!props.multiline;

    return (
      <View style={[{ gap: Spacing.xs, width: '100%' }, containerStyle]}>
        {label ? (
          <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.medium, color: colors.textSecondary }}>
            {label}
          </Text>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: isMultiline ? 'flex-start' : 'center',
            borderWidth: 1,
            borderColor: hasError ? colors.error : colors.border,
            borderRadius: BorderRadius.md,
            backgroundColor: colors.surfaceSecondary,
          }}
        >
          {leftIcon ? (
            <View style={{ paddingLeft: Spacing.md, paddingTop: isMultiline ? Spacing.md : 0 }}>{leftIcon}</View>
          ) : null}
          <TextInput
            ref={ref}
            style={[
              {
                flex: 1,
                paddingVertical: Spacing.sm + 2,
                paddingHorizontal: Spacing.md,
                minHeight: 48,
                color: colors.text,
                fontSize: FontSize.md,
              },
              isMultiline && { minHeight: 96, textAlignVertical: 'top' },
              style,
            ]}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            {...props}
          />
          {rightIcon ? <View style={{ paddingRight: Spacing.md }}>{rightIcon}</View> : null}
        </View>
        {error ? (
          <Text style={{ fontSize: FontSize.xs, color: colors.error }}>{error}</Text>
        ) : helperText ? (
          <Text style={{ fontSize: FontSize.xs, color: colors.textMuted }}>{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

Input.displayName = 'Input';
