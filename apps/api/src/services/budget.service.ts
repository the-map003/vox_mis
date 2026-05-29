import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';

export type CreateBudgetInput = {
  name: string;
  fiscalYear: number;
  startDate: string;
  endDate: string;
  totalAmount: number;
  notes?: string;
};

export type UpdateBudgetInput = {
  name?: string;
  fiscalYear?: number;
  startDate?: string;
  endDate?: string;
  totalAmount?: number;
  notes?: string;
};

export type CreateBudgetLineInput = {
  expenseCategoryId: string;
  description?: string;
  allocatedAmount: number;
};

export type UpdateBudgetLineInput = {
  expenseCategoryId?: string;
  description?: string;
  allocatedAmount?: number;
};

export class BudgetService {
  async list(filters?: { status?: string; fiscalYear?: number; page?: number; pageSize?: number }) {
    const where: Prisma.BudgetWhereInput = {};
    if (filters?.status) where.status = filters.status as never;
    if (filters?.fiscalYear) where.fiscalYear = filters.fiscalYear;

    const page = filters?.page ?? 1;
    const pageSize = filters?.pageSize ?? 20;

    const [items, totalItems] = await prisma.$transaction([
      prisma.budget.findMany({
        where,
        include: {
          lines: {
            include: { expenseCategory: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.budget.count({ where }),
    ]);

    const budgets = items.map((b) => {
      const totalAllocated = b.lines.reduce(
        (sum, l) => sum.plus(l.allocatedAmount),
        new Prisma.Decimal(0),
      );
      const totalSpent = b.lines.reduce(
        (sum, l) => sum.plus(l.spentAmount),
        new Prisma.Decimal(0),
      );
      return { ...b, totalAllocated, totalSpent };
    });

    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    return {
      items: budgets,
      pagination: { page, pageSize, totalItems, totalPages },
    };
  }

  async getActive() {
    const budget = await prisma.budget.findFirst({
      where: { status: 'ACTIVE' },
      include: {
        lines: {
          include: { expenseCategory: true },
        },
      },
    });
    if (!budget) return null;

    const totalAllocated = budget.lines.reduce(
      (sum, l) => sum.plus(l.allocatedAmount),
      new Prisma.Decimal(0),
    );
    const totalSpent = budget.lines.reduce(
      (sum, l) => sum.plus(l.spentAmount),
      new Prisma.Decimal(0),
    );

    return { ...budget, totalAllocated, totalSpent };
  }

  async getById(id: string) {
    const budget = await prisma.budget.findUnique({
      where: { id },
      include: {
        lines: {
          include: {
            expenseCategory: true,
            transactions: { orderBy: { date: 'desc' as const }, take: 5 },
          },
        },
      },
    });
    if (!budget) return null;

    const lines = budget.lines.map((l) => ({
      ...l,
      remaining: l.allocatedAmount.minus(l.spentAmount),
      percentUsed: l.allocatedAmount.isZero()
        ? new Prisma.Decimal(0)
        : l.spentAmount.div(l.allocatedAmount).mul(100),
    }));

    const totalAllocated = budget.lines.reduce(
      (sum, l) => sum.plus(l.allocatedAmount),
      new Prisma.Decimal(0),
    );
    const totalSpent = budget.lines.reduce(
      (sum, l) => sum.plus(l.spentAmount),
      new Prisma.Decimal(0),
    );

    return { ...budget, lines, totalAllocated, totalSpent };
  }

  async getVariance(id: string) {
    const budget = await prisma.budget.findUnique({
      where: { id },
      include: {
        lines: { include: { expenseCategory: true } },
      },
    });
    if (!budget) return null;

    const variance = budget.lines.map((line) => ({
      budgetLineId: line.id,
      category: line.expenseCategory.name,
      description: line.description,
      allocated: line.allocatedAmount,
      spent: line.spentAmount,
      remaining: line.allocatedAmount.minus(line.spentAmount),
      variance: line.allocatedAmount.minus(line.spentAmount),
      percentUsed: line.allocatedAmount.isZero()
        ? new Prisma.Decimal(0)
        : line.spentAmount.div(line.allocatedAmount).mul(100),
    }));

    const totals = {
      allocated: budget.lines.reduce((s, l) => s.plus(l.allocatedAmount), new Prisma.Decimal(0)),
      spent: budget.lines.reduce((s, l) => s.plus(l.spentAmount), new Prisma.Decimal(0)),
    };

    return {
      budgetId: budget.id,
      budgetName: budget.name,
      fiscalYear: budget.fiscalYear,
      lines: variance,
      totals: {
        ...totals,
        remaining: totals.allocated.minus(totals.spent),
        percentUsed: totals.allocated.isZero()
          ? new Prisma.Decimal(0)
          : totals.spent.div(totals.allocated).mul(100),
      },
    };
  }

  async create(data: CreateBudgetInput, createdById: string) {
    return prisma.budget.create({
      data: {
        name: data.name,
        fiscalYear: data.fiscalYear,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        totalAmount: new Prisma.Decimal(data.totalAmount),
        notes: data.notes ?? null,
        createdById,
      },
    });
  }

  async update(id: string, data: UpdateBudgetInput) {
    const existing = await prisma.budget.findUnique({ where: { id } });
    if (!existing) return null;

    const updateData: Prisma.BudgetUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.fiscalYear !== undefined) updateData.fiscalYear = data.fiscalYear;
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate);
    if (data.totalAmount !== undefined) updateData.totalAmount = new Prisma.Decimal(data.totalAmount);
    if (data.notes !== undefined) updateData.notes = data.notes;

    return prisma.budget.update({ where: { id }, data: updateData });
  }

  async setStatus(id: string, status: string, approvedById?: string) {
    const existing = await prisma.budget.findUnique({ where: { id } });
    if (!existing) return null;

    const data: Prisma.BudgetUpdateInput = { status: status as never };
    if (status === 'APPROVED' && approvedById) {
      data.approvedById = approvedById;
      data.approvedAt = new Date();
    }

    return prisma.budget.update({ where: { id }, data });
  }

  async addLine(budgetId: string, data: CreateBudgetLineInput) {
    const budget = await prisma.budget.findUnique({ where: { id: budgetId } });
    if (!budget) return null;

    return prisma.budgetLine.create({
      data: {
        budget: { connect: { id: budgetId } },
        expenseCategory: { connect: { id: data.expenseCategoryId } },
        description: data.description ?? null,
        allocatedAmount: new Prisma.Decimal(data.allocatedAmount),
      },
      include: { expenseCategory: true },
    });
  }

  async updateLine(budgetId: string, lineId: string, data: UpdateBudgetLineInput) {
    const line = await prisma.budgetLine.findFirst({
      where: { id: lineId, budgetId },
    });
    if (!line) return null;

    const updateData: Prisma.BudgetLineUpdateInput = {};
    if (data.description !== undefined) updateData.description = data.description;
    if (data.allocatedAmount !== undefined) {
      updateData.allocatedAmount = new Prisma.Decimal(data.allocatedAmount);
    }
    if (data.expenseCategoryId !== undefined) {
      updateData.expenseCategory = { connect: { id: data.expenseCategoryId } };
    }

    return prisma.budgetLine.update({
      where: { id: lineId },
      data: updateData,
      include: { expenseCategory: true },
    });
  }

  async removeLine(budgetId: string, lineId: string) {
    const line = await prisma.budgetLine.findFirst({
      where: { id: lineId, budgetId },
    });
    if (!line) return null;

    return prisma.budgetLine.delete({ where: { id: lineId } });
  }

  async remove(id: string) {
    const budget = await prisma.budget.findUnique({
      where: { id },
      include: { lines: { select: { id: true } } },
    });
    if (!budget) return null;

    const lineIds = budget.lines.map((l) => l.id);

    return prisma.$transaction(async (tx) => {
      if (lineIds.length > 0) {
        await tx.transaction.updateMany({
          where: { budgetLineId: { in: lineIds } },
          data: { budgetLineId: null },
        });
      }
      return tx.budget.delete({ where: { id } });
    });
  }
}
