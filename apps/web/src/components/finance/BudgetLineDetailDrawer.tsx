'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { DetailDrawer } from '@/components/finance/DetailDrawer';
import { TableSkeleton } from '@/components/shared/LoadingSkeleton';
import { listTransactions, type BudgetLineItem } from '@/services/finance.service';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';

type BudgetLineDetailDrawerProps = {
  line: BudgetLineItem;
  onClose: () => void;
};

export function BudgetLineDetailDrawer({ line, onClose }: BudgetLineDetailDrawerProps) {
  const alloc = Number(line.allocatedAmount);
  const spent = Number(line.spentAmount);
  const rem = line.remaining != null ? Number(line.remaining) : alloc - spent;
  const pct = line.percentUsed != null
    ? Math.round(Number(line.percentUsed))
    : alloc > 0 ? Math.round((spent / alloc) * 100) : 0;

  const { data, isLoading } = useQuery({
    queryKey: ['budget-line-expenses', line.id],
    queryFn: () =>
      listTransactions({
        type: 'EXPENSE',
        budgetLineId: line.id,
        page: 1,
        pageSize: 20,
      }),
  });

  const expenses = data?.data ?? [];

  return (
    <DetailDrawer
      title="Budget Line — Spending"
      onClose={onClose}
      fields={[
        { label: 'Category', value: line.expenseCategory.name },
        { label: 'Description', value: line.description ?? '—' },
        { label: 'Allocated (plan)', value: formatCurrency(alloc) },
        { label: 'Spent (actual)', value: formatCurrency(spent) },
        {
          label: 'Remaining',
          value: (
            <span className={cn(rem >= 0 ? 'text-emerald-600' : 'text-red-600 font-semibold')}>
              {formatCurrency(rem)}
              {rem < 0 && ' — over budget on this line'}
            </span>
          ),
        },
        {
          label: 'Usage',
          value: (
            <div className="space-y-2">
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full',
                    pct >= 100 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500',
                  )}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">{pct}% of this line&apos;s allocation used</p>
            </div>
          ),
        },
        {
          label: 'How spending is tracked',
          value: (
            <p className="text-xs text-slate-500 leading-relaxed">
              When you record an expense under Finance → Expenses and select this budget line,
              the <strong>Spent</strong> amount here increases automatically.
            </p>
          ),
        },
        {
          label: `Linked expenses (${expenses.length})`,
          value: isLoading ? (
            <TableSkeleton rows={3} cols={3} />
          ) : expenses.length === 0 ? (
            <p className="text-xs text-slate-500 italic">
              No expenses linked yet. Record one in Expenses and pick this budget line.
            </p>
          ) : (
            <ul className="space-y-2">
              {expenses.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{tx.description}</p>
                    <p className="text-slate-500">{formatDate(tx.date)}</p>
                  </div>
                  <span className="shrink-0 font-mono font-semibold text-red-600 dark:text-red-400">
                    {formatCurrency(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ),
        },
      ]}
      footer={
        <Link
          href="/finance/expenses"
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-500)] hover:underline"
        >
          Record expense against this line
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      }
    />
  );
}
