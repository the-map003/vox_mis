'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import {
  declareEventAvailability,
  getMyEventAvailability,
} from '@/services/attendance.service';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Props = {
  eventId: string;
  eventDate: string;
};

export function MemberEventAvailability({ eventId, eventDate }: Props) {
  const queryClient = useQueryClient();
  const isPast = new Date(eventDate) < new Date();

  const { data, isLoading } = useQuery({
    queryKey: ['my-event-availability', eventId],
    queryFn: () => getMyEventAvailability(eventId),
    enabled: !!eventId,
  });

  const availability = data?.data;
  const [available, setAvailable] = useState<boolean | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (availability?.willAttend === true) {
      setAvailable(true);
      setReason('');
    } else if (availability?.willAttend === false) {
      setAvailable(false);
      setReason(availability.availabilityNote ?? '');
    }
  }, [availability?.willAttend, availability?.availabilityNote]);

  const saveMut = useMutation({
    mutationFn: (body: { available: boolean; reason?: string }) =>
      declareEventAvailability(eventId, body),
    onSuccess: () => {
      toast.success('Availability saved');
      queryClient.invalidateQueries({ queryKey: ['my-event-availability', eventId] });
      queryClient.invalidateQueries({ queryKey: ['event', eventId] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to save availability')),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (available === null) {
      toast.error('Please choose whether you are available');
      return;
    }
    if (!available && !reason.trim()) {
      toast.error('Please provide a reason when you are not available');
      return;
    }
    saveMut.mutate({
      available,
      reason: available ? undefined : reason.trim(),
    });
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 animate-pulse h-40" />
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border)]">
        <h2 className="font-semibold">Your availability</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Let the choir know if you can attend this event.
          {isPast && ' This event has already passed — you can still update your record.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAvailable(true)}
            className={cn(
              'flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors',
              available === true
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10'
                : 'border-[var(--border)] hover:border-emerald-300',
            )}
          >
            <CheckCircle2
              className={cn('h-6 w-6 shrink-0', available === true ? 'text-emerald-600' : 'text-slate-400')}
            />
            <div>
              <div className="font-medium text-sm">Available</div>
              <div className="text-xs text-slate-500">I plan to attend</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setAvailable(false)}
            className={cn(
              'flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors',
              available === false
                ? 'border-red-500 bg-red-50 dark:bg-red-500/10'
                : 'border-[var(--border)] hover:border-red-300',
            )}
          >
            <XCircle
              className={cn('h-6 w-6 shrink-0', available === false ? 'text-red-600' : 'text-slate-400')}
            />
            <div>
              <div className="font-medium text-sm">Not available</div>
              <div className="text-xs text-slate-500">I cannot attend</div>
            </div>
          </button>
        </div>

        {available === false && (
          <div>
            <label htmlFor="availability-reason" className="block text-sm font-medium mb-1.5">
              Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              id="availability-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="e.g. Work commitment, travel, illness…"
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
            />
          </div>
        )}

        {availability?.availabilityAt && (
          <p className="text-xs text-slate-400">
            Last updated: {new Date(availability.availabilityAt).toLocaleString()}
          </p>
        )}

        <button
          type="submit"
          disabled={saveMut.isPending || available === null}
          className="rounded-lg bg-[var(--accent-400)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
        >
          {saveMut.isPending ? 'Saving…' : 'Save availability'}
        </button>
      </form>
    </div>
  );
}
