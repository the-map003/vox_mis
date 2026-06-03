'use client';

import { Trash2, X } from 'lucide-react';

type BulkSelectionBarProps = {
  selectedCount: number;
  onClear: () => void;
  onDelete: () => void;
  deleting?: boolean;
  label?: string;
  /** Plural form when count !== 1 (default: label + "s") */
  pluralLabel?: string;
  deleteLabel?: string;
  onPermanentDelete?: () => void;
  permanentDeleting?: boolean;
  permanentDeleteLabel?: string;
};

export function BulkSelectionBar({
  selectedCount,
  onClear,
  onDelete,
  deleting,
  label = 'row',
  pluralLabel,
  deleteLabel = 'Delete selected',
  onPermanentDelete,
  permanentDeleting,
  permanentDeleteLabel = 'Delete permanently',
}: BulkSelectionBarProps) {
  if (selectedCount === 0) return null;

  const plural = selectedCount === 1 ? label : (pluralLabel ?? `${label}s`);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-400)]/30 bg-[var(--accent-400)]/5 px-4 py-3">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-medium text-[var(--accent-500)]">
          {selectedCount} {plural} selected
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          <X className="h-3.5 w-3.5" /> Clear
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting || permanentDeleting}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-50 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          {deleting ? 'Working…' : deleteLabel}
        </button>
        {onPermanentDelete && (
          <button
            type="button"
            onClick={onPermanentDelete}
            disabled={deleting || permanentDeleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            {permanentDeleting ? 'Deleting…' : permanentDeleteLabel}
          </button>
        )}
      </div>
    </div>
  );
}
