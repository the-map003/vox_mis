'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EVENT_TYPES } from '@/lib/constants';
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '@/lib/datetimeLocal';

export type EventFormValues = {
  title: string;
  type: string;
  eventDate: string;
  endDate: string;
  location: string;
  description: string;
};

type EventFormModalProps = {
  mode: 'create' | 'edit';
  open: boolean;
  initial?: Partial<EventFormValues>;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
};

const emptyForm: EventFormValues = {
  title: '',
  type: 'REHEARSAL',
  eventDate: '',
  endDate: '',
  location: '',
  description: '',
};

export function EventFormModal({
  mode,
  open,
  initial,
  submitting,
  onClose,
  onSubmit,
}: EventFormModalProps) {
  const [form, setForm] = useState<EventFormValues>(emptyForm);

  useEffect(() => {
    if (!open) return;
    setForm({
      title: initial?.title ?? '',
      type: initial?.type ?? 'REHEARSAL',
      eventDate: initial?.eventDate ?? '',
      endDate: initial?.endDate ?? '',
      location: initial?.location ?? '',
      description: initial?.description ?? '',
    });
  }, [open, initial]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      title: form.title.trim(),
      type: form.type,
      eventDate: fromDateTimeLocalValue(form.eventDate),
    };
    if (form.endDate) body.endDate = fromDateTimeLocalValue(form.endDate);
    if (form.location.trim()) body.location = form.location.trim();
    if (form.description.trim()) body.description = form.description.trim();
    onSubmit(body);
  }

  const title = mode === 'create' ? 'Create Event' : 'Edit Event';
  const submitLabel = mode === 'create' ? 'Create Event' : 'Save Changes';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0) + t.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Start Date *</label>
              <input
                required
                type="datetime-local"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">End Date</label>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
            >
              {submitting ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Map API event to form datetime-local fields. */
export function eventToFormValues(event: {
  title: string;
  type: string;
  eventDate: string;
  endDate: string | null;
  location: string | null;
  description: string | null;
}): EventFormValues {
  return {
    title: event.title,
    type: event.type,
    eventDate: toDateTimeLocalValue(event.eventDate),
    endDate: toDateTimeLocalValue(event.endDate),
    location: event.location ?? '',
    description: event.description ?? '',
  };
}
