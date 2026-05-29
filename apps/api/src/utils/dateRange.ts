/** Parse YYYY-MM-DD (from HTML date inputs) as inclusive local calendar-day bounds. */
function parseYmd(dateStr: string): [number, number, number] {
  const [ys, ms, ds] = dateStr.split('-');
  return [Number(ys), Number(ms), Number(ds)];
}

export function parseDateStart(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = parseYmd(dateStr);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  return new Date(dateStr);
}

export function parseDateEnd(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = parseYmd(dateStr);
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }
  return new Date(dateStr);
}

export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function monthKeyLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function quarterKeyLocal(d: Date): string {
  const q = Math.floor(d.getMonth() / 3) + 1;
  return `${d.getFullYear()}-Q${q}`;
}

export function yearKeyLocal(d: Date): string {
  return String(d.getFullYear());
}

export function formatMonthLabel(key: string): string {
  const [y, m] = key.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleString('default', { month: 'long', year: 'numeric' });
}

export function formatQuarterLabel(key: string): string {
  const [y, q] = key.split('-Q');
  return `Q${q} ${y}`;
}

export function buildDateRangeFilter(startDate: string, endDate: string) {
  return {
    gte: parseDateStart(startDate),
    lte: parseDateEnd(endDate),
  };
}

/** Recorded transactions that were not rejected (includes pending + approved). */
export const RECORDED_TRANSACTION_FILTER = {
  rejectionReason: null,
} as const;
