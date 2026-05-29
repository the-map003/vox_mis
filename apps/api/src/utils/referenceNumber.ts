import type { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';

export const RECEIPT_PREFIX = 'RCT';
export const INCOME_REFERENCE_PREFIX = 'INC';
export const EXPENSE_REFERENCE_PREFIX = 'EXP';

type DbClient = typeof prisma | Prisma.TransactionClient;

function parseSequence(value: string | null | undefined, prefix: string): number {
  if (!value) return 0;
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  const match = value.match(pattern);
  if (!match?.[1]) return 0;
  return Number.parseInt(match[1], 10);
}

async function nextFromValues(prefix: string, values: Array<string | null | undefined>, pad = 5) {
  let max = 0;
  for (const value of values) {
    max = Math.max(max, parseSequence(value, prefix));
  }
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
}

export async function generateContributionReceiptNumber(client: DbClient = prisma) {
  const recent = await client.contribution.findMany({
    where: { receiptNumber: { startsWith: `${RECEIPT_PREFIX}-` } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { receiptNumber: true },
  });
  return nextFromValues(RECEIPT_PREFIX, recent.map((r) => r.receiptNumber));
}

export async function generateTransactionReference(
  type: 'INCOME' | 'EXPENSE',
  client: DbClient = prisma,
) {
  const prefix = type === 'INCOME' ? INCOME_REFERENCE_PREFIX : EXPENSE_REFERENCE_PREFIX;
  const recent = await client.transaction.findMany({
    where: {
      type,
      reference: { startsWith: `${prefix}-` },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { reference: true },
  });
  return nextFromValues(prefix, recent.map((r) => r.reference));
}

export function normalizeOptionalRef(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
