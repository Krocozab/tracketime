import { useApp } from '@/context/AppContext';

export function useSettings() {
  const { settings, loading, updateSettings } = useApp();
  return { settings, loading, updateSettings };
}
