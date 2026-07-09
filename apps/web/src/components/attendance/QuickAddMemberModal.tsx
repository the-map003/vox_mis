'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { VOICE_PARTS, VOICE_PART_LABELS } from '@/lib/constants';

export type QuickAddMemberInput = {
  firstName: string;
  lastName: string;
  voicePart?: string;
  phone?: string;
  present: boolean;
};

type QuickAddMemberModalProps = {
  open: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (data: QuickAddMemberInput) => void;
};

const inputCls =
  'w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';

export function QuickAddMemberModal({ open, submitting, onClose, onSubmit }: QuickAddMemberModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [voicePart, setVoicePart] = useState('');
  const [phone, setPhone] = useState('');
  const [present, setPresent] = useState(true);

  useEffect(() => {
    if (!open) return;
    setFirstName('');
    setLastName('');
    setVoicePart('');
    setPhone('');
    setPresent(true);
  }, [open]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    onSubmit({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(voicePart ? { voicePart } : {}),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      present,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold">Quick Add Member</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Register a guest on the spot. An admin can complete their profile later.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quick-first-name" className="block text-sm font-medium mb-1.5">
                First name <span className="text-red-500">*</span>
              </label>
              <input
                id="quick-first-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={inputCls}
                placeholder="Jean"
              />
            </div>
            <div>
              <label htmlFor="quick-last-name" className="block text-sm font-medium mb-1.5">
                Last name <span className="text-red-500">*</span>
              </label>
              <input
                id="quick-last-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={inputCls}
                placeholder="Mukiza"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-voice-part" className="block text-sm font-medium mb-1.5">
              Voice part
            </label>
            <select
              id="quick-voice-part"
              value={voicePart}
              onChange={(e) => setVoicePart(e.target.value)}
              className={inputCls}
            >
              <option value="">Not set</option>
              {VOICE_PARTS.map((part) => (
                <option key={part} value={part}>
                  {VOICE_PART_LABELS[part] ?? part}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quick-phone" className="block text-sm font-medium mb-1.5">
              Phone
            </label>
            <input
              id="quick-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
              placeholder="+250 …"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={present}
              onChange={(e) => setPresent(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[var(--accent-400)] focus:ring-[var(--accent-400)]"
            />
            <span className="text-sm">Mark as present for this event</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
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
              className="rounded-lg bg-[var(--accent-400)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
            >
              {submitting ? 'Adding…' : 'Add & Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
