import { Stack } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';
import { Colors } from '@/constants/colors';

export default function RootLayout() {
  const { colors, themeMode } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ presentation: 'modal' }} />
      <Stack.Screen name="settings" />
    </Stack>
  );
}