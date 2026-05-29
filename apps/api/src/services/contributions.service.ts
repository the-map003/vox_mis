import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import {
  generateContributionReceiptNumber,
  normalizeOptionalRef,
} from '../utils/referenceNumber.js';

export type ContributionListFilters = {
  page: number;
  pageSize: number;
  memberId?: string;
  contributionTypeId?: string;
  status?: string;
  periodMonth?: number;
  periodYear?: number;
};

export type ContributionSummaryFilters = {
  periodMonth?: number;
  periodYear?: number;
  contributionTypeId?: string;
};

export class ContributionsService {
  async list(filters: ContributionListFilters) {
    const where: Prisma.ContributionWhereInput = {
      ...(filters.memberId ? { memberId: filters.memberId } : {}),
      ...(filters.contributionTypeId ? { contributionTypeId: filters.contributionTypeId } : {}),
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.periodMonth ? { periodMonth: filters.periodMonth } : {}),
      ...(filters.periodYear ? { periodYear: filters.periodYear } : {}),
    };

    const [items, totalItems] = await prisma.$transaction([
      prisma.contribution.findMany({
        where,
        include: {
          member: { select: { id: true, memberNumber: true, firstName: true, lastName: true } },
          contributionType: { select: { id: true, name: true, defaultAmount: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.contribution.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async summary(filters: ContributionSummaryFilters) {
    const where: Prisma.ContributionWhereInput = {
      ...(filters.contributionTypeId ? { contributionTypeId: filters.contributionTypeId } : {}),
      ...(filters.periodMonth ? { periodMonth: filters.periodMonth } : {}),
      ...(filters.periodYear ? { periodYear: filters.periodYear } : {}),
    };

    const [byStatus, byType, totals] = await Promise.all([
      prisma.contribution.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.contribution.groupBy({
        by: ['contributionTypeId'],
        where,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.contribution.aggregate({
        where,
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    return { byStatus, byType, totals };
  }

  async overdue() {
    return prisma.contribution.findMany({
      where: { status: 'OVERDUE' },
      include: {
        member: {
          select: {
            id: true,
            memberNumber: true,
            firstName: true,
            lastName: true,
            phone: true,
            whatsappNumber: true,
            email: true,
          },
        },
        contributionType: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  async getById(id: string) {
    return prisma.contribution.findUnique({
      where: { id },
      include: {
        member: { select: { id: true, memberNumber: true, firstName: true, lastName: true } },
        contributionType: true,
      },
    });
  }

  async create(
    data: {
      memberId: string;
      contributionTypeId: string;
      amount: number;
      dueDate: string;
      paidDate?: string;
      status?: string;
      paymentMethod?: string;
      receiptNumber?: string;
      notes?: string;
      periodMonth?: number;
      periodYear?: number;
    },
    recordedById: string,
  ) {
    const createData: Record<string, unknown> = {
      memberId: data.memberId,
      contributionTypeId: data.contributionTypeId,
      amount: new Prisma.Decimal(data.amount),
      dueDate: new Date(data.dueDate),
      status: (data.status as never) ?? 'PENDING',
      recordedById,
    };
    if (data.paidDate) createData.paidDate = new Date(data.paidDate);
    if (data.paymentMethod !== undefined) createData.paymentMethod = data.paymentMethod;
    createData.receiptNumber =
      normalizeOptionalRef(data.receiptNumber) ?? (await generateContributionReceiptNumber());
    if (data.notes !== undefined) createData.notes = data.notes;
    if (data.periodMonth !== undefined) createData.periodMonth = data.periodMonth;
    if (data.periodYear !== undefined) createData.periodYear = data.periodYear;

    return prisma.contribution.create({
      data: createData as never,
      include: {
        member: { select: { id: true, memberNumber: true, firstName: true, lastName: true } },
        contributionType: { select: { id: true, name: true } },
      },
    });
  }

  async update(
    id: string,
    data: {
      memberId?: string;
      contributionTypeId?: string;
      amount?: number;
      dueDate?: string;
      paidDate?: string | null;
      status?: string;
      paymentMethod?: string | null;
      receiptNumber?: string | null;
      notes?: string | null;
      periodMonth?: number | null;
      periodYear?: number | null;
    },
  ) {
    const existing = await prisma.contribution.findUnique({ where: { id } });
    if (!existing) return null;

    const updateData: Record<string, unknown> = {};
    if (data.memberId !== undefined) updateData.memberId = data.memberId;
    if (data.contributionTypeId !== undefined) updateData.contributionTypeId = data.contributionTypeId;
    if (data.amount !== undefined) updateData.amount = new Prisma.Decimal(data.amount);
    if (data.dueDate !== undefined) updateData.dueDate = new Date(data.dueDate);
    if (data.paidDate !== undefined) updateData.paidDate = data.paidDate ? new Date(data.paidDate) : null;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.paymentMethod !== undefined) updateData.paymentMethod = data.paymentMethod;
    if (data.receiptNumber !== undefined) updateData.receiptNumber = data.receiptNumber;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.periodMonth !== undefined) updateData.periodMonth = data.periodMonth;
    if (data.periodYear !== undefined) updateData.periodYear = data.periodYear;

    return prisma.contribution.update({
      where: { id },
      data: updateData as never,
      include: {
        member: { select: { id: true, memberNumber: true, firstName: true, lastName: true } },
        contributionType: { select: { id: true, name: true } },
      },
    });
  }

  async bulkUpdateStatus(ids: string[], status: string) {
    return prisma.contribution.updateMany({
      where: { id: { in: ids } },
      data: { status: status as never },
    });
  }

  async remove(id: string) {
    const existing = await prisma.contribution.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.contribution.delete({ where: { id } });
  }

  async bulkDelete(ids: string[]) {
    const result = await prisma.contribution.deleteMany({ where: { id: { in: ids } } });
    return { count: result.count };
  }

  async generateDues(month: number, year: number, contributionTypeId: string) {
    const contribType = await prisma.contributionType.findUnique({ where: { id: contributionTypeId } });
    if (!contribType) throw new ContributionTypeNotFoundError();

    return prisma.$transaction(async (tx) => {
      const activeMembers = await tx.member.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      const existing = await tx.contribution.findMany({
        where: {
          contributionTypeId,
          periodMonth: month,
          periodYear: year,
        },
        select: { memberId: true },
      });
      const existingMemberIds = new Set(existing.map((c) => c.memberId));

      const membersToGenerate = activeMembers.filter((m) => !existingMemberIds.has(m.id));
      if (membersToGenerate.length === 0) return { created: 0 };

      const dueDate = new Date(year, month - 1, 28);

      const rows = [];
      for (const m of membersToGenerate) {
        rows.push({
          memberId: m.id,
          contributionTypeId,
          amount: contribType.defaultAmount,
          dueDate,
          status: 'PENDING' as const,
          periodMonth: month,
          periodYear: year,
          receiptNumber: await generateContributionReceiptNumber(tx),
        });
      }

      const result = await tx.contribution.createMany({ data: rows });

      return { created: result.count };
    });
  }

  async previewNextReceiptNumber() {
    return generateContributionReceiptNumber();
  }

  async getOverdueMembers() {
    return prisma.contribution.findMany({
      where: {
        status: 'OVERDUE',
      },
      select: {
        id: true,
        amount: true,
        dueDate: true,
        periodMonth: true,
        periodYear: true,
        contributionType: { select: { id: true, name: true } },
        member: {
          select: {
            id: true,
            memberNumber: true,
            firstName: true,
            lastName: true,
            phone: true,
            whatsappNumber: true,
            email: true,
          },
        },
      },
      orderBy: { dueDate: 'asc' },
    });
  }
}

export class ContributionTypeNotFoundError extends Error {
  constructor() {
    super('Contribution type not found');
    this.name = 'ContributionTypeNotFoundError';
  }
}
