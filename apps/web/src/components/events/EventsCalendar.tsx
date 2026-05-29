'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, MapPin, CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalendarEventItem = {
  id: string;
  title: string;
  type: string;
  eventDate: string;
  location?: string | null;
  endDate?: string | null;
};

const TYPE_LABELS: Record<string, string> = {
  REHEARSAL: 'Rehearsal',
  MASS: 'Mass',
  MEETING: 'Meeting',
  EVENT: 'Event',
};

const TYPE_STYLES: Record<string, { dot: string; border: string; bg: string; badge: string }> = {
  REHEARSAL: {
    dot: 'bg-blue-500',
    border: 'border-l-blue-500',
    bg: 'bg-blue-50/80 hover:bg-blue-50 dark:bg-blue-950/30 dark:hover:bg-blue-950/50',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
  },
  MASS: {
    dot: 'bg-purple-500',
    border: 'border-l-purple-500',
    bg: 'bg-purple-50/80 hover:bg-purple-50 dark:bg-purple-950/30 dark:hover:bg-purple-950/50',
    badge: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
  },
  MEETING: {
    dot: 'bg-amber-500',
    border: 'border-l-amber-500',
    bg: 'bg-amber-50/80 hover:bg-amber-50 dark:bg-amber-950/30 dark:hover:bg-amber-950/50',
    badge: 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
  },
  EVENT: {
    dot: 'bg-rose-500',
    border: 'border-l-rose-500',
    bg: 'bg-rose-50/80 hover:bg-rose-50 dark:bg-rose-950/30 dark:hover:bg-rose-950/50',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200',
  },
};

const DEFAULT_STYLE = {
  dot: 'bg-slate-400',
  border: 'border-l-slate-400',
  bg: 'bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10',
  badge: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300',
};

function typeStyle(type: string) {
  return TYPE_STYLES[type] ?? DEFAULT_STYLE;
}

function formatEventTime(iso: string) {
  try {
    return format(parseISO(iso), 'HH:mm');
  } catch {
    return '—';
  }
}

function formatTimeRange(eventDate: string, endDate?: string | null) {
  const start = formatEventTime(eventDate);
  if (!endDate) return start;
  const end = formatEventTime(endDate);
  return start === end ? start : `${start} – ${end}`;
}

type EventsCalendarProps = {
  year: number;
  month: number;
  events: Record<string, CalendarEventItem[]>;
  loading?: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday: () => void;
};

export function EventsCalendar({
  year,
  month,
  events,
  loading,
  onPrevMonth,
  onNextMonth,
  onGoToday,
}: EventsCalendarProps) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(todayKey);

  useEffect(() => {
    if (!selectedDateKey) return;
    const [y, m] = selectedDateKey.split('-').map(Number);
    if (y === year && m === month) return;
    if (year === today.getFullYear() && month === today.getMonth() + 1) {
      setSelectedDateKey(todayKey);
    } else {
      setSelectedDateKey(`${year}-${String(month).padStart(2, '0')}-01`);
    }
  }, [year, month, selectedDateKey, todayKey, today]);

  const monthLabel = new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

  const monthEventCount = useMemo(
    () => Object.values(events).reduce((sum, list) => sum + list.length, 0),
    [events],
  );

  const cells = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    const startDow = firstDay.getDay();
    const result: Array<{ day: number | null; dateKey: string }> = [];
    for (let i = 0; i < startDow; i++) result.push({ day: null, dateKey: '' });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      result.push({ day: d, dateKey });
    }
    return result;
  }, [year, month]);

  const selectedEvents = selectedDateKey ? [...(events[selectedDateKey] ?? [])].sort(
    (a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime(),
  ) : [];

  const selectedLabel = selectedDateKey
    ? format(parseISO(`${selectedDateKey}T12:00:00`), 'EEEE, d MMMM yyyy')
    : 'Select a day';

  const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="rounded-xl border border-[var(--border)] p-2.5 text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-[10rem] text-center">
            <h2 className="text-xl font-semibold tracking-tight">{monthLabel}</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {monthEventCount} {monthEventCount === 1 ? 'event' : 'events'} this month
            </p>
          </div>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            className="rounded-xl border border-[var(--border)] p-2.5 text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={() => {
              onGoToday();
              setSelectedDateKey(todayKey);
            }}
            className="self-center rounded-xl border border-[var(--accent-400)]/40 bg-[var(--accent-400)]/10 px-4 py-2 text-sm font-medium text-[var(--accent-500)] hover:bg-[var(--accent-400)]/15 transition-colors"
          >
            Go to today
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02] px-4 py-3">
        <span className="text-xs font-medium text-slate-500 w-full sm:w-auto">Event types:</span>
        {Object.entries(TYPE_LABELS).map(([key, label]) => {
          const s = typeStyle(key);
          return (
            <div key={key} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', s.dot)} />
              {label}
            </div>
          );
        })}
      </div>

      {/* Calendar grid — fits all screen widths */}
      {loading ? (
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {Array.from({ length: 35 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square sm:min-h-[5.5rem] lg:min-h-[7rem] animate-pulse rounded-lg sm:rounded-xl bg-slate-200/60 dark:bg-slate-700/40"
            />
          ))}
        </div>
      ) : (
        <div className="w-full">
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-1 sm:mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, i) => (
              <div
                key={name}
                className="py-1 sm:py-2 text-center text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                <span className="hidden sm:inline">
                  {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}
                </span>
                <span className="sm:hidden">{name}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {cells.map((cell, idx) => {
              if (!cell.day) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="aspect-square sm:aspect-auto sm:min-h-[5.5rem] lg:min-h-[7rem] rounded-lg sm:rounded-xl"
                  />
                );
              }

              const dayEvents = events[cell.dateKey] ?? [];
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;
              const dow = new Date(year, month - 1, cell.day).getDay();
              const isWeekend = dow === 0 || dow === 6;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={cn(
                    'aspect-square sm:aspect-auto sm:min-h-[5.5rem] lg:min-h-[7rem] rounded-lg sm:rounded-xl border p-1 sm:p-2 text-left transition-all flex flex-col',
                    'hover:border-[var(--accent-400)]/50 hover:shadow-sm min-w-0',
                    isWeekend && !isSelected && 'bg-slate-50/80 dark:bg-white/[.02]',
                    !isWeekend && !isSelected && 'bg-[var(--card)]',
                    isSelected && 'border-[var(--accent-400)] ring-2 ring-[var(--accent-400)]/25 shadow-md z-[1]',
                    isToday && !isSelected && 'border-[var(--accent-400)]/60 bg-[var(--accent-400)]/5',
                    !isSelected && !isToday && 'border-[var(--border)]',
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-1 shrink-0 w-full">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-xs sm:text-sm font-semibold mx-auto sm:mx-0',
                        isToday
                          ? 'bg-[var(--accent-400)] text-white'
                          : isSelected
                            ? 'text-[var(--accent-500)]'
                            : 'text-slate-700 dark:text-slate-200',
                      )}
                    >
                      {cell.day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="hidden sm:inline rounded-full bg-slate-200/80 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>
                  {/* Mobile: type dots only */}
                  <div className="flex flex-wrap justify-center gap-0.5 mt-auto pt-0.5 sm:hidden">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span key={ev.id} className={cn('h-1.5 w-1.5 rounded-full', typeStyle(ev.type).dot)} />
                    ))}
                  </div>
                  {/* Tablet+ : time + title */}
                  <div className="hidden sm:flex flex-1 flex-col gap-1 overflow-hidden mt-1">
                    {dayEvents.slice(0, 2).map((ev) => {
                      const s = typeStyle(ev.type);
                      return (
                        <div
                          key={ev.id}
                          className={cn('rounded-md border-l-[3px] px-1.5 py-1 min-w-0', s.border, s.bg)}
                        >
                          <p className="text-[10px] font-medium text-slate-500 leading-none mb-0.5">
                            {formatEventTime(ev.eventDate)}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight">
                            {ev.title}
                          </p>
                        </div>
                      );
                    })}
                    {dayEvents.length > 2 && (
                      <p className="text-[10px] font-medium text-[var(--accent-500)] px-1">
                        +{dayEvents.length - 2} more
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 sm:hidden text-center">
            Tap a day to see full event details below.
          </p>
        </div>
      )}

      {/* Selected day detail */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--border)] bg-slate-50/50 dark:bg-white/[.02] px-5 py-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-[var(--accent-500)]" />
            <div>
              <h3 className="font-semibold text-base">{selectedLabel}</h3>
              <p className="text-sm text-slate-500">
                {selectedEvents.length === 0
                  ? 'No events scheduled'
                  : `${selectedEvents.length} ${selectedEvents.length === 1 ? 'event' : 'events'} scheduled`}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {selectedEvents.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Tap a highlighted day on the calendar to see its events here.
            </p>
          ) : (
            <ul className="space-y-3">
              {selectedEvents.map((ev) => {
                const s = typeStyle(ev.type);
                const typeLabel = TYPE_LABELS[ev.type] ?? ev.type;
                return (
                  <li key={ev.id}>
                    <Link
                      href={`/events/${ev.id}`}
                      className={cn(
                        'flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[var(--border)] border-l-4 p-4 transition-colors',
                        s.border,
                        'hover:bg-slate-50 dark:hover:bg-white/[.03]',
                      )}
                    >
                      <div className="flex items-start gap-3 sm:min-w-[5.5rem]">
                        <div className="rounded-lg bg-slate-100 dark:bg-white/10 px-3 py-2 text-center shrink-0">
                          <p className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-none">
                            {formatEventTime(ev.eventDate)}
                          </p>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', s.badge)}>
                              {typeLabel}
                            </span>
                          </div>
                          <h4 className="font-semibold text-slate-900 dark:text-slate-100">{ev.title}</h4>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {formatTimeRange(ev.eventDate, ev.endDate)}
                            </span>
                            {ev.location && (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                {ev.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="sm:ml-auto text-sm font-medium text-[var(--accent-500)] shrink-0">
                        View details →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
