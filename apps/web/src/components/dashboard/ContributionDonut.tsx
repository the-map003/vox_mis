'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip } from 'recharts';

type Props = {
  paid: number;
  pending: number;
  overdue: number;
};

const SEGMENTS = [
  { name: 'Paid', color: 'var(--success)' },
  { name: 'Pending', color: 'var(--warning)' },
  { name: 'Overdue', color: 'var(--danger)' },
] as const;

export function ContributionDonut({ paid, pending, overdue }: Props) {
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

  const total = paid + pending + overdue;
  const rate = total > 0 ? Math.round((paid / total) * 100) : 0;

  const data = useMemo(
    () =>
      SEGMENTS.map((s, i) => ({
        name: s.name,
        value: [paid, pending, overdue][i],
        color: s.color,
      })).filter((d) => (d.value ?? 0) > 0),
    [paid, pending, overdue],
  );

  const chart = useMemo(() => {
    if (size.width <= 0 || size.height <= 0 || data.length === 0) return null;

    const pad = 12;
    const maxRadius = Math.min((size.width - pad * 2) / 2, (size.height - pad * 2) / 2);
    const outer = Math.floor(maxRadius);
    const inner = Math.floor(outer * 0.58);
    const cx = size.width / 2;
    const cy = size.height / 2;

    return (
      <PieChart width={size.width} height={size.height}>
        <Pie
          data={data}
          innerRadius={inner}
          outerRadius={outer}
          paddingAngle={data.length > 1 ? 3 : 0}
          dataKey="value"
          cx={cx}
          cy={cy}
          isAnimationActive={false}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: unknown, name: unknown) => [`${value}`, `${name}`]}
          wrapperStyle={{ zIndex: 10 }}
        />
      </PieChart>
    );
  }, [data, size.height, size.width]);

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col">
      <h3 className="text-sm font-semibold mb-2 shrink-0">Collection Rate</h3>

      <div className="flex flex-col min-h-0 flex-1 gap-2">
        <div ref={containerRef} className="relative h-44 sm:h-48 min-w-0 w-full flex-1">
          {chart}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <div className="font-mono text-2xl font-bold">{rate}%</div>
              <div className="text-xs text-slate-500">Collected</div>
            </div>
          </div>
        </div>

        {data.length > 0 && (
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 shrink-0 text-xs">
            {data.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                {item.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
