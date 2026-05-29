'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

type DataPoint = {
  month: string;
  income: number;
  expenses: number;
};

type Props = {
  data: DataPoint[];
};

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload) return null;
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 shadow-lg">
      <p className="text-xs font-medium text-slate-500 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-sm" style={{ color: p.color }}>
          {p.name}: {new Intl.NumberFormat('en-RW').format(p.value)} RWF
        </p>
      ))}
    </div>
  );
}

function formatMonthLabel(key: string) {
  const [year, month] = key.split('-');
  if (!year || !month) return key;
  const d = new Date(Number(year), Number(month) - 1, 1);
  return d.toLocaleDateString('en-RW', { month: 'short', year: '2-digit' });
}

export function IncomeExpenseChart({ data }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      const rect = entry?.contentRect;
      if (!rect) return;
      const width = Math.floor(rect.width);
      const height = Math.floor(rect.height);
      if (width > 0 && height > 0) setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chartData = useMemo(
    () => data.map((row) => ({ ...row, month: formatMonthLabel(row.month) })),
    [data],
  );

  const chart = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) return null;
    return (
      <BarChart
        width={size.width}
        height={size.height}
        data={chartData}
        barGap={4}
        margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="income" name="Income" fill="var(--primary-600)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expenses" name="Expenses" fill="var(--accent-400)" radius={[4, 4, 0, 0]} />
      </BarChart>
    );
  }, [chartData, size.height, size.width]);

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
      <h3 className="text-sm font-semibold mb-2">Income vs Expenses</h3>
      <div ref={containerRef} className="h-56 min-w-0 w-full">
        {chart}
      </div>
    </div>
  );
}
