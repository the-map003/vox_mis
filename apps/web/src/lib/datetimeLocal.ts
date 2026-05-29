/** Convert ISO date string to `datetime-local` input value (local timezone). */
export function toDateTimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Build API ISO datetime from `datetime-local` value. */
export function fromDateTimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}
