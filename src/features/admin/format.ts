import { formatShortDate, formatTimeOfDay } from '@/lib/format';

/** "14:05 · 07/12/2026" cho mốc thời gian ở các màn quản trị; thiếu hoặc sai thì "—". */
export function formatDateTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : `${formatTimeOfDay(date)} · ${formatShortDate(date)}`;
}
