import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import {
  generateTransactionReference,
  normalizeOptionalRef,
} from '../utils/referenceNumber.js';
import {
  buildDateRangeFilter,
  parseDateStart,
  parseDateEnd,
  RECORDED_TRANSACTION_FILTER,
} from '../utils/dateRange.js';

export type TransactionListFilters = {
  page: number;
  pageSize: number;
  type?: 'INCOME' | 'EXPENSE';
  dateFrom?: string;
  dateTo?: string;
  incomeCategoryId?: string;
  expenseCategoryId?: string;
  budgetLineId?: string;
  isApproved?: boolean;
};

export type CreateTransactionInput = {
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  description: string;
  date: string;
  reference?: string;
  incomeCategoryId?: string;
  expenseCategoryId?: string;
  budgetLineId?: string;
};

export type UpdateTransactionInput = {
  type?: 'INCOME' | 'EXPENSE';
  amount?: number;
  description?: string;
  date?: string;
  reference?: string;
  incomeCategoryId?: string | null;
  expenseCategoryId?: string | null;
  budgetLineId?: string | null;
};

export class TransactionsService {
  async list(filters: TransactionListFilters) {
    const where: Prisma.TransactionWhereInput = {};

    if (filters.type) where.type = filters.type;
    if (filters.incomeCategoryId) where.incomeCategoryId = filters.incomeCategoryId;
    if (filters.expenseCategoryId) where.expenseCategoryId = filters.expenseCategoryId;
    if (filters.budgetLineId) where.budgetLineId = filters.budgetLineId;
    if (filters.isApproved !== undefined) where.isApproved = filters.isApproved;

    if (filters.dateFrom || filters.dateTo) {
      where.date = {};
      if (filters.dateFrom && filters.dateTo) {
        where.date = buildDateRangeFilter(filters.dateFrom, filters.dateTo);
      } else {
        if (filters.dateFrom) where.date.gte = parseDateStart(filters.dateFrom);
        if (filters.dateTo) where.date.lte = parseDateEnd(filters.dateTo);
      }
    }

    const [items, totalItems] = await prisma.$transaction([
      prisma.transaction.findMany({
        where,
        include: {
          incomeCategory: true,
          expenseCategory: true,
          budgetLine: { include: { expenseCategory: true } },
        },
        orderBy: { date: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.transaction.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async summary(dateFrom?: string, dateTo?: string) {
    const dateFilter: Prisma.TransactionWhereInput = {};
    if (dateFrom || dateTo) {
      dateFilter.date = {};
      if (dateFrom && dateTo) {
        dateFilter.date = buildDateRangeFilter(dateFrom, dateTo);
      } else {
        if (dateFrom) dateFilter.date.gte = parseDateStart(dateFrom);
        if (dateTo) dateFilter.date.lte = parseDateEnd(dateTo);
      }
    }

    const recordedWhere = { ...dateFilter, ...RECORDED_TRANSACTION_FILTER };

    const [income, expenses, monthlyRows, pendingIncome, pendingExpenses] = await prisma.$transaction([
      prisma.transaction.aggregate({
        where: { ...recordedWhere, type: 'INCOME' },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { ...recordedWhere, type: 'EXPENSE' },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: recordedWhere,
        select: { type: true, amount: true, date: true },
        orderBy: { date: 'asc' },
      }),
      prisma.transaction.count({
        where: { ...dateFilter, type: 'INCOME', isApproved: false, rejectionReason: null },
      }),
      prisma.transaction.count({
        where: { ...dateFilter, type: 'EXPENSE', isApproved: false, rejectionReason: null },
      }),
    ]);

    const totalIncome = income._sum.amount ?? new Prisma.Decimal(0);
    const totalExpenses = expenses._sum.amount ?? new Prisma.Decimal(0);
    const netBalance = totalIncome.minus(totalExpenses);

    const monthMap = new Map<string, { income: Prisma.Decimal; expenses: Prisma.Decimal }>();
    for (const tx of monthlyRows) {
      const d = new Date(tx.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthMap.get(key) ?? { income: new Prisma.Decimal(0), expenses: new Prisma.Decimal(0) };
      if (tx.type === 'INCOME') bucket.income = bucket.income.plus(tx.amount);
      else bucket.expenses = bucket.expenses.plus(tx.amount);
      monthMap.set(key, bucket);
    }

    const monthlyData = [...monthMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, vals]) => ({
        month,
        income: vals.income.toNumber(),
        expenses: vals.expenses.toNumber(),
      }));

    return {
      totalIncome: totalIncome.toNumber(),
      totalExpenses: totalExpenses.toNumber(),
      netBalance: netBalance.toNumber(),
      monthlyData,
      pendingCount: pendingIncome + pendingExpenses,
    };
  }

  async getById(id: string) {
    return prisma.transaction.findUnique({
      where: { id },
      include: {
        incomeCategory: true,
        expenseCategory: true,
        budgetLine: { include: { expenseCategory: true, budget: true } },
      },
    });
  }

  async create(data: CreateTransactionInput, recordedById: string) {
    const reference =
      normalizeOptionalRef(data.reference) ?? (await generateTransactionReference(data.type));

    const txData: Prisma.TransactionCreateInput = {
      type: data.type,
      amount: new Prisma.Decimal(data.amount),
      description: data.description,
      date: new Date(data.date),
      reference,
      recordedById,
      isApproved: true,
      approvedById: recordedById,
      approvedAt: new Date(),
      ...(data.incomeCategoryId
        ? { incomeCategory: { connect: { id: data.incomeCategoryId } } }
        : {}),
      ...(data.expenseCategoryId
        ? { expenseCategory: { connect: { id: data.expenseCategoryId } } }
        : {}),
      ...(data.budgetLineId
        ? { budgetLine: { connect: { id: data.budgetLineId } } }
        : {}),
    };

    if (data.type === 'EXPENSE' && data.budgetLineId) {
      return prisma.$transaction(async (tx) => {
        const transaction = await tx.transaction.create({ data: txData });
        await tx.budgetLine.update({
          where: { id: data.budgetLineId! },
          data: { spentAmount: { increment: data.amount } },
        });
        return transaction;
      });
    }

    return prisma.transaction.create({ data: txData });
  }

  async update(id: string, data: UpdateTransactionInput) {
    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) return null;

    const updateData: Prisma.TransactionUpdateInput = {};
    if (data.type !== undefined) updateData.type = data.type;
    if (data.amount !== undefined) updateData.amount = new Prisma.Decimal(data.amount);
    if (data.description !== undefined) updateData.description = data.description;
    if (data.date !== undefined) updateData.date = new Date(data.date);
    if (data.reference !== undefined) updateData.reference = data.reference;

    if (data.incomeCategoryId !== undefined) {
      updateData.incomeCategory = data.incomeCategoryId
        ? { connect: { id: data.incomeCategoryId } }
        : { disconnect: true };
    }
    if (data.expenseCategoryId !== undefined) {
      updateData.expenseCategory = data.expenseCategoryId
        ? { connect: { id: data.expenseCategoryId } }
        : { disconnect: true };
    }

    const amountChanged = data.amount !== undefined && !existing.amount.equals(new Prisma.Decimal(data.amount));
    const budgetLineChanged = data.budgetLineId !== undefined;
    const needsBudgetAdjust =
      existing.type === 'EXPENSE' && (amountChanged || budgetLineChanged);

    if (needsBudgetAdjust || budgetLineChanged) {
      return prisma.$transaction(async (tx) => {
        if (existing.budgetLineId && (amountChanged || budgetLineChanged)) {
          await tx.budgetLine.update({
            where: { id: existing.budgetLineId },
            data: { spentAmount: { decrement: existing.amount } },
          });
        }

        if (data.budgetLineId !== undefined) {
          updateData.budgetLine = data.budgetLineId
            ? { connect: { id: data.budgetLineId } }
            : { disconnect: true };
        }

        const transaction = await tx.transaction.update({
          where: { id },
          data: updateData,
        });

        const newBudgetLineId = data.budgetLineId ?? existing.budgetLineId;
        const newAmount = data.amount !== undefined
          ? new Prisma.Decimal(data.amount)
          : existing.amount;
        const effectiveType = data.type ?? existing.type;

        if (effectiveType === 'EXPENSE' && newBudgetLineId && data.budgetLineId !== null) {
          await tx.budgetLine.update({
            where: { id: newBudgetLineId },
            data: { spentAmount: { increment: newAmount } },
          });
        }

        return transaction;
      });
    }

    return prisma.transaction.update({ where: { id }, data: updateData });
  }

  async approve(id: string, approvedById: string) {
    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) return null;
    if (existing.isApproved) return existing;

    return prisma.transaction.update({
      where: { id },
      data: {
        isApproved: true,
        approvedById,
        approvedAt: new Date(),
        rejectionReason: null,
      },
    });
  }

  async reject(id: string, rejectionReason: string) {
    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) return null;

    return prisma.transaction.update({
      where: { id },
      data: {
        isApproved: false,
        approvedById: null,
        approvedAt: null,
        rejectionReason,
      },
    });
  }

  async softDelete(id: string) {
    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) return null;

    return prisma.$transaction(async (tx) => {
      if (existing.type === 'EXPENSE' && existing.budgetLineId) {
        await tx.budgetLine.update({
          where: { id: existing.budgetLineId },
          data: { spentAmount: { decrement: existing.amount } },
        });
      }
      return tx.transaction.delete({ where: { id } });
    });
  }

  async previewNextReference(type: 'INCOME' | 'EXPENSE') {
    return generateTransactionReference(type);
  }

  async bulkDelete(ids: string[]) {
    const items = await prisma.transaction.findMany({ where: { id: { in: ids } } });
    if (items.length === 0) return { count: 0 };

    return prisma.$transaction(async (tx) => {
      for (const existing of items) {
        if (existing.type === 'EXPENSE' && existing.budgetLineId) {
          await tx.budgetLine.update({
            where: { id: existing.budgetLineId },
            data: { spentAmount: { decrement: existing.amount } },
          });
        }
      }
      const result = await tx.transaction.deleteMany({ where: { id: { in: ids } } });
      return { count: result.count };
    });
  }
}
