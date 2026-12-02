import { format, parseISO, startOfDay, endOfDay, isToday, isTomorrow, isYesterday, addDays, differenceInDays } from 'date-fns';
import { ru } from 'date-fns/locale';

export { parseISO };

export const dateUtils = {
  formatDate(date: Date | string, pattern: string = 'd MMMM yyyy'): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, pattern, { locale: ru });
  },

  formatTime(date: Date | string): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'HH:mm', { locale: ru });
  },

  formatDateTime(date: Date | string): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'd MMMM yyyy, HH:mm', { locale: ru });
  },

  getDayName(date: Date | string): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'EEEE', { locale: ru });
  },

  getShortDayName(date: Date | string): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'EEE', { locale: ru });
  },

  getDayKey(date: Date | string): string {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, 'yyyy-MM-dd');
  },

  isToday(date: Date | string): boolean {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return isToday(d);
  },

  isTomorrow(date: Date | string): boolean {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return isTomorrow(d);
  },

  isYesterday(date: Date | string): boolean {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return isYesterday(d);
  },

  isPast(date: Date | string): boolean {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return d < startOfDay(new Date());
  },

  isFuture(date: Date | string): boolean {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return d > endOfDay(new Date());
  },

  getRelativeDayLabel(date: Date | string): string {
    if (this.isToday(date)) return 'Сегодня';
    if (this.isTomorrow(date)) return 'Завтра';
    if (this.isYesterday(date)) return 'Вчера';
    return this.formatDate(date);
  },

  getDaysUntil(date: Date | string): number {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return differenceInDays(startOfDay(d), startOfDay(new Date()));
  },

  addDays(date: Date | string, days: number): Date {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return addDays(d, days);
  },

  getStartOfDay(date: Date | string): Date {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return startOfDay(d);
  },

  getEndOfDay(date: Date | string): Date {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return endOfDay(d);
  },

  parseTime(timeString: string): { hours: number; minutes: number } {
    const [hours, minutes] = timeString.split(':').map(Number);
    return { hours, minutes };
  },

  combineDateAndTime(date: Date, timeString: string): Date {
    const { hours, minutes } = this.parseTime(timeString);
    const result = new Date(date);
    result.setHours(hours, minutes, 0, 0);
    return result;
  },
};