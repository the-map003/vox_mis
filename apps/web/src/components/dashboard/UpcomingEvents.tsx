'use client';

import { formatDate } from '@/lib/formatters';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { CalendarDays, MapPin } from 'lucide-react';

type Event = {
  id: string;
  title: string;
  type: string;
  eventDate: string;
  location?: string | null;
};

type Props = {
  events: Event[];
};

export function UpcomingEvents({ events }: Props) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <h3 className="text-sm font-semibold mb-4">Upcoming Events</h3>
      <div className="space-y-3">
        {events.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-4">No upcoming events</p>
        )}
        {events.map((ev) => (
          <div key={ev.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-black/[.02] dark:hover:bg-white/[.02]">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent-400)]/10 shrink-0">
              <CalendarDays className="h-4 w-4 text-[var(--accent-500)]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{ev.title}</p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <StatusBadge status={ev.type} />
                <span className="text-xs text-slate-400">{formatDate(ev.eventDate)}</span>
                {ev.location && (
                  <span className="flex items-center gap-0.5 text-xs text-slate-400">
                    <MapPin className="h-3 w-3" />
                    {ev.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
