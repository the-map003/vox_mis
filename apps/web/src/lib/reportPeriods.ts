/** Local calendar date as YYYY-MM-DD (for HTML date inputs). */
export function localDateInputValue(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export type ReportPeriodPreset = 'custom' | 'today' | 'month' | 'quarter' | 'year';

export function getPresetDateRange(preset: ReportPeriodPreset): { startDate: string; endDate: string } {
  const today = new Date();
  const endDate = localDateInputValue(today);

  if (preset === 'today') {
    return { startDate: endDate, endDate };
  }

  if (preset === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startDate: localDateInputValue(start), endDate };
  }

  if (preset === 'quarter') {
    const qStartMonth = Math.floor(today.getMonth() / 3) * 3;
    const start = new Date(today.getFullYear(), qStartMonth, 1);
    return { startDate: localDateInputValue(start), endDate };
  }

  if (preset === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    return { startDate: localDateInputValue(start), endDate };
  }

  const start = new Date(today);
  start.setMonth(start.getMonth() - 3);
  return { startDate: localDateInputValue(start), endDate };
}

/** Regroup API calendar events (UTC date keys) by the user's local calendar day. */
export function regroupEventsByLocalDate<T extends { eventDate: string }>(
  grouped: Record<string, T[]>,
): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const list of Object.values(grouped)) {
    for (const ev of list) {
      const d = new Date(ev.eventDate);
      const key = localDateInputValue(d);
      if (!out[key]) out[key] = [];
      out[key].push(ev);
    }
  }
  for (const key of Object.keys(out)) {
    const list = out[key];
    if (list) list.sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
  }
  return out;
}
