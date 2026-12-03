/** Local YYYY-MM-DD formatting and arithmetic immune to UTC shift and DST fall-back. */
export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayDateKey(): string {
  return formatDateKey(new Date());
}

export function addDaysToKey(dateKey: string, offsetDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return todayDateKey();
  return formatDateKey(new Date(y, m - 1, d + offsetDays));
}
