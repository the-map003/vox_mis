'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type ChartContainerProps = {
  children: (size: { width: number; height: number }) => React.ReactNode;
  className?: string;
  minHeight?: number;
};

/** Measures a container before rendering Recharts to avoid width/height -1 warnings. */
export function ChartContainer({ children, className, minHeight = 256 }: ChartContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const width = Math.floor(rect.width);
      const height = Math.floor(rect.height);
      if (width > 0 && height > 0) setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn('min-w-0 w-full', className)}
      style={{ minHeight }}
    >
      {size.width > 0 && size.height > 0 ? children(size) : null}
    </div>
  );
}
