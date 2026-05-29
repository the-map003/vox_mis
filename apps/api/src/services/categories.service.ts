import { prisma } from '../config/database.js';

export class CategoriesService {
  // ─── Income Categories ───────────────────────────────────────────────────────

  async listIncomeCategories() {
    return prisma.incomeCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async createIncomeCategory(data: { name: string; description?: string }) {
    return prisma.incomeCategory.create({ data });
  }

  async updateIncomeCategory(
    id: string,
    data: { name?: string; description?: string; isActive?: boolean },
  ) {
    const existing = await prisma.incomeCategory.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.incomeCategory.update({ where: { id }, data });
  }

  async deleteIncomeCategory(id: string) {
    const existing = await prisma.incomeCategory.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.incomeCategory.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // ─── Expense Categories ──────────────────────────────────────────────────────

  async listExpenseCategories() {
    return prisma.expenseCategory.findMany({ orderBy: { name: 'asc' } });
  }

  async createExpenseCategory(data: { name: string; description?: string }) {
    return prisma.expenseCategory.create({ data });
  }

  async updateExpenseCategory(
    id: string,
    data: { name?: string; description?: string; isActive?: boolean },
  ) {
    const existing = await prisma.expenseCategory.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.expenseCategory.update({ where: { id }, data });
  }

  async deleteExpenseCategory(id: string) {
    const existing = await prisma.expenseCategory.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.expenseCategory.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
