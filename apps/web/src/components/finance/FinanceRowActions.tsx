'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Pencil, Trash2, ChevronDown, MoreVertical, Archive } from 'lucide-react';
import { cn } from '@/lib/utils';

type FinanceRowActionsProps = {
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  disabled?: boolean;
  showEdit?: boolean;
  showDelete?: boolean;
  deleteLabel?: string;
  deleteIcon?: typeof Trash2;
  onPermanentDelete?: () => void;
  permanentDeleteLabel?: string;
  /** inline = visible icon buttons; menu = compact dropdown (default) */
  variant?: 'inline' | 'menu';
};

type MenuItem = {
  key: string;
  label: string;
  icon: typeof Eye;
  onClick: () => void;
  tone: 'default' | 'danger';
};

export function FinanceRowActions({
  onView,
  onEdit,
  onDelete,
  disabled,
  showEdit = true,
  showDelete = true,
  deleteLabel = 'Delete record',
  deleteIcon: DeleteIcon = Trash2,
  onPermanentDelete,
  permanentDeleteLabel = 'Delete permanently',
  variant = 'menu',
}: FinanceRowActionsProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });

  const items: MenuItem[] = [
    { key: 'view', label: 'View details', icon: Eye, onClick: onView, tone: 'default' },
    ...(showEdit && onEdit
      ? [{ key: 'edit', label: 'Update record', icon: Pencil, onClick: onEdit, tone: 'default' as const }]
      : []),
    ...(showDelete && onDelete
      ? [{ key: 'delete', label: deleteLabel, icon: DeleteIcon, onClick: onDelete, tone: 'danger' as const }]
      : []),
    ...(onPermanentDelete
      ? [
          {
            key: 'permanent',
            label: permanentDeleteLabel,
            icon: Trash2,
            onClick: onPermanentDelete,
            tone: 'danger' as const,
          },
        ]
      : []),
  ];

  useEffect(() => {
    if (!open) return;

    function updatePosition() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const panelWidth = 208;
      const panelHeight = 168;
      const gap = 6;

      let left = rect.right - panelWidth;
      let top = rect.bottom + gap;

      if (left < 8) left = 8;
      if (left + panelWidth > window.innerWidth - 8) {
        left = window.innerWidth - panelWidth - 8;
      }
      if (top + panelHeight > window.innerHeight - 8) {
        top = rect.top - panelHeight - gap;
      }

      setMenuPos({ top, left });
    }

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function runAction(item: MenuItem) {
    setOpen(false);
    item.onClick();
  }

  if (variant === 'inline') {
    return (
      <div
        className={cn(
          'inline-flex items-stretch overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-sm',
          disabled && 'pointer-events-none opacity-40',
        )}
      >
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              title={item.label}
              onClick={() => runAction(item)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors',
                index > 0 && 'border-l border-[var(--border)]',
                item.tone === 'danger'
                  ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const menu = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          style={{ top: menuPos.top, left: menuPos.left }}
          className="fixed z-[100] w-52 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-2xl ring-1 ring-black/5 dark:ring-white/10"
        >
          <div className="border-b border-[var(--border)] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Actions</p>
          </div>
          <div className="p-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => runAction(item)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                    item.tone === 'danger'
                      ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                      item.tone === 'danger'
                        ? 'bg-red-100 text-red-600 dark:bg-red-500/15'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition-all',
          'hover:border-[var(--accent-400)]/40 hover:bg-slate-50 hover:text-slate-900',
          'dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
          open && 'border-[var(--accent-400)]/50 ring-2 ring-[var(--accent-400)]/20',
          disabled && 'cursor-not-allowed opacity-40',
        )}
      >
        <MoreVertical className="h-3.5 w-3.5 text-slate-400" />
        <span>Actions</span>
        <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {typeof document !== 'undefined' && createPortal(menu, document.body)}
    </>
  );
}
