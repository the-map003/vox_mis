'use client';

import { X } from 'lucide-react';

export type DetailField = {
  label: string;
  value: React.ReactNode;
};

type DetailDrawerProps = {
  title: string;
  fields: DetailField[];
  onClose: () => void;
  footer?: React.ReactNode;
};

export function DetailDrawer({ title, fields, onClose, footer }: DetailDrawerProps) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--card)] shadow-xl border-l border-[var(--border)] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>
        <dl className="p-6 space-y-4">
          {fields.map((field) => (
            <div key={field.label}>
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{field.label}</dt>
              <dd className="mt-1 text-sm text-slate-800 dark:text-slate-100">{field.value ?? '—'}</dd>
            </div>
          ))}
        </dl>
        {footer && (
          <div className="border-t border-[var(--border)] px-6 py-4">{footer}</div>
        )}
      </div>
    </>
  );
}
