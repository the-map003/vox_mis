'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { VOICE_PART_LABELS } from '@/lib/constants';

type Props = {
  data: Array<{ voicePart: string | null; _count: { _all: number } }>;
};

const COLORS = [
  'var(--accent-400)',
  'var(--primary-500)',
  'var(--purple-500)',
  'var(--success)',
  '#f472b6',
  '#fb923c',
];

export function VoicePartChart({ data }: Props) {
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

  const chartData = data
    .filter((d) => d.voicePart)
    .map((d) => ({
      part: VOICE_PART_LABELS[d.voicePart!] ?? d.voicePart,
      count: d._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  const chart = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) return null;
    return (
      <BarChart
        width={size.width}
        height={size.height}
        data={chartData}
        layout="vertical"
        barSize={18}
        margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
      >
        <XAxis type="number" tick={{ fontSize: 11 }} />
        <YAxis dataKey="part" type="category" tick={{ fontSize: 11 }} width={80} />
        <Tooltip />
        <Bar dataKey="count" name="Members" radius={[0, 4, 4, 0]}>
          {chartData.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    );
  }, [chartData, size.height, size.width]);

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
      <h3 className="text-sm font-semibold mb-2">Members by Voice Part</h3>
      <div ref={containerRef} className="h-52 min-w-0 w-full">
        {chart}
      </div>
    </div>
  );
}
