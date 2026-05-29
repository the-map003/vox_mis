'use client';

import { formatCurrency, formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';

type Transaction = {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: string | number;
  description: string;
  date: string;
};

type Props = {
  transactions: Transaction[];
};

export function RecentTransactions({ transactions }: Props) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
      <h3 className="text-sm font-semibold mb-4">Recent Transactions</h3>
      <div className="space-y-3">
        {transactions.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-4">No transactions yet</p>
        )}
        {transactions.map((tx) => (
          <div key={tx.id} className="flex items-center gap-3">
            <div
              className={cn(
                'h-2.5 w-2.5 rounded-full shrink-0',
                tx.type === 'INCOME' ? 'bg-emerald-500' : 'bg-red-500',
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm truncate">{tx.description}</p>
              <p className="text-xs text-slate-400">{formatDate(tx.date)}</p>
            </div>
            <div
              className={cn(
                'text-sm font-mono font-medium shrink-0',
                tx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
              )}
            >
              {tx.type === 'INCOME' ? '+' : '-'}{formatCurrency(tx.amount)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
