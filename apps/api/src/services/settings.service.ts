import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../config/database.js';
import type { SystemRole } from '@prisma/client';

export type AuditLogFilters = {
  page: number;
  pageSize: number;
  entity?: string;
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
};

export class SettingsService {
  async getOrgSettings() {
    const existing = await prisma.organizationSettings.findFirst();
    if (existing) return existing;
    return prisma.organizationSettings.create({ data: {} });
  }

  async updateOrgSettings(data: {
    choirName?: string;
    tagline?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    currency?: string;
    currencySymbol?: string;
    dateFormat?: string;
    fiscalYearStart?: number;
    timezone?: string;
  }) {
    const settings = await this.getOrgSettings();
    return prisma.organizationSettings.update({
      where: { id: settings.id },
      data,
    });
  }

  async listUsers() {
    return prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        member: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            memberNumber: true,
            photoUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async inviteUser(email: string, role: SystemRole) {
    const tempPassword = crypto.randomBytes(8).toString('hex');
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role,
        isActive: true,
        isEmailVerified: false,
      },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return { user, tempPassword };
  }

  async changeUserRole(id: string, role: SystemRole) {
    return prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });
  }

  async deactivateUser(id: string) {
    return prisma.user.update({
      where: { id },
      data: { isActive: false, refreshToken: null },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });
  }

  async listAuditLogs(filters: AuditLogFilters) {
    const where: Record<string, unknown> = {};
    if (filters.entity) where.entity = filters.entity;
    if (filters.userId) where.userId = filters.userId;
    if (filters.dateFrom || filters.dateTo) {
      const createdAt: Record<string, Date> = {};
      if (filters.dateFrom) createdAt.gte = new Date(filters.dateFrom);
      if (filters.dateTo) createdAt.lte = new Date(filters.dateTo);
      where.createdAt = createdAt;
    }

    const [items, totalItems] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, email: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async listContributionTypes() {
    return prisma.contributionType.findMany({ orderBy: { name: 'asc' } });
  }

  async createContributionType(data: {
    name: string;
    description?: string;
    defaultAmount: number;
    isRecurring?: boolean;
    isActive?: boolean;
  }) {
    return prisma.contributionType.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        defaultAmount: new Decimal(data.defaultAmount),
        isRecurring: data.isRecurring ?? true,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateContributionType(
    id: string,
    data: {
      name?: string;
      description?: string;
      defaultAmount?: number;
      isRecurring?: boolean;
      isActive?: boolean;
    },
  ) {
    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = data.description;
    if (data.defaultAmount !== undefined) update.defaultAmount = new Decimal(data.defaultAmount);
    if (data.isRecurring !== undefined) update.isRecurring = data.isRecurring;
    if (data.isActive !== undefined) update.isActive = data.isActive;

    return prisma.contributionType.update({ where: { id }, data: update });
  }

  async deleteContributionType(id: string) {
    const existing = await prisma.contributionType.findUnique({ where: { id } });
    if (!existing) return null;

    const usageCount = await prisma.contribution.count({ where: { contributionTypeId: id } });
    if (usageCount > 0) {
      const item = await prisma.contributionType.update({
        where: { id },
        data: { isActive: false },
      });
      return { mode: 'deactivated' as const, usageCount, item };
    }

    await prisma.contributionType.delete({ where: { id } });
    return { mode: 'deleted' as const, usageCount: 0, item: existing };
  }

  async listIncomeCategories() {
    return prisma.incomeCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async listExpenseCategories() {
    return prisma.expenseCategory.findMany({ orderBy: { name: 'asc' } });
  }
}
