/** Parse GET /contributions/summary (Prisma groupBy shape). */
export type ContributionSummaryRaw = {
  byStatus?: Array<{
    status: string;
    _count?: { _all?: number };
    _sum?: { amount?: string | number | null };
  }>;
};

export function toNumber(value: unknown): number {
  if (value == null) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : 0;
  }
  if (typeof value === 'object' && value !== null) {
    const obj = value as { toNumber?: () => number; toString?: () => string };
    if (typeof obj.toNumber === 'function') return toNumber(obj.toNumber());
    if (typeof obj.toString === 'function') return toNumber(obj.toString());
  }
  return 0;
}

/** RWF — net balance at or below this (but not negative) shows as a warning. */
export const NET_BALANCE_LOW_THRESHOLD = 100_000;

export type NetBalanceTone = 'positive' | 'warning' | 'negative';

export function getNetBalanceTone(
  netBalance: number,
  opts?: { lowThreshold?: number; referenceAmount?: number },
): NetBalanceTone {
  const baseThreshold = opts?.lowThreshold ?? NET_BALANCE_LOW_THRESHOLD;
  const threshold =
    opts?.referenceAmount != null && opts.referenceAmount > 0
      ? Math.max(baseThreshold, opts.referenceAmount * 0.05)
      : baseThreshold;

  if (netBalance < 0) return 'negative';
  if (netBalance <= threshold) return 'warning';
  return 'positive';
}

export function netBalanceTextClass(tone: NetBalanceTone): string {
  switch (tone) {
    case 'negative':
      return 'text-red-600 dark:text-red-400';
    case 'warning':
      return 'text-amber-600 dark:text-amber-400';
    case 'positive':
      return 'text-emerald-600 dark:text-emerald-400';
  }
}

export function netBalanceKpiVariant(tone: NetBalanceTone): 'default' | 'amber' | 'red' {
  switch (tone) {
    case 'negative':
      return 'red';
    case 'warning':
      return 'amber';
    case 'positive':
      return 'default';
  }
}

export function parseContributionSummary(data: ContributionSummaryRaw | null | undefined) {
  const byStatus = data?.byStatus ?? [];
  const row = (status: string) => byStatus.find((s) => s.status === status);

  return {
    paidAmount: toNumber(row('PAID')?._sum?.amount),
    pendingAmount: toNumber(row('PENDING')?._sum?.amount),
    overdueAmount: toNumber(row('OVERDUE')?._sum?.amount),
    paidCount: row('PAID')?._count?._all ?? 0,
    pendingCount: row('PENDING')?._count?._all ?? 0,
    overdueCount: row('OVERDUE')?._count?._all ?? 0,
  };
}
