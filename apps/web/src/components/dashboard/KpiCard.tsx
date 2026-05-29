'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type KpiCardProps = {
  icon: ReactNode;
  label: string;
  value: string;
  numericValue?: number;
  change?: number;
  changeLabel?: string;
  variant?: 'default' | 'amber' | 'red';
  valueClassName?: string;
};

function AnimatedNumber({ target }: { target: number }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const duration = 800;
    const steps = 30;
    const stepTime = duration / steps;
    let step = 0;
    const interval = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(target * eased));
      if (step >= steps) clearInterval(interval);
    }, stepTime);
    return () => clearInterval(interval);
  }, [target]);

  return <>{current.toLocaleString('en-RW')}</>;
}

export function KpiCard({
  icon,
  label,
  value,
  numericValue,
  change,
  changeLabel,
  variant = 'default',
  valueClassName,
}: KpiCardProps) {
  const borderColor = variant === 'red'
    ? 'border-red-200 dark:border-red-900/50'
    : variant === 'amber'
      ? 'border-amber-200 dark:border-amber-900/50'
      : 'border-[var(--border)]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'rounded-2xl border bg-[var(--card)] p-5 transition-shadow hover:shadow-md',
        borderColor,
      )}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-400)]/10">
          {icon}
        </div>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <div className={cn('font-mono text-2xl lg:text-3xl font-bold', valueClassName)}>
        {numericValue != null ? <AnimatedNumber target={numericValue} /> : value}
      </div>
      {change != null && (
        <div className="mt-2 flex items-center gap-1">
          {change >= 0 ? (
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          ) : (
            <TrendingDown className="h-3.5 w-3.5 text-red-500" />
          )}
          <span
            className={cn(
              'text-xs font-medium',
              change >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
            )}
          >
            {change >= 0 ? '+' : ''}{change}%
          </span>
          {changeLabel && (
            <span className="text-xs text-slate-400">{changeLabel}</span>
          )}
        </div>
      )}
    </motion.div>
  );
}
