import { prisma } from '../config/database.js';

export type CategoryDeleteResult =
  | { mode: 'deleted'; usageCount: 0; item: { id: string; name: string } }
  | { mode: 'deactivated'; usageCount: number; item: { id: string; name: string; isActive: boolean } };

export type CategoryBulkDeleteResult = {
  deleted: number;
  deactivated: number;
  notFound: number;
  items: Array<{ id: string; mode: 'deleted' | 'deactivated' | 'not_found'; name?: string }>;
};

export class CategoriesService {
  // ─── Income Categories ───────────────────────────────────────────────────────

  async listIncomeCategories() {
    return prisma.incomeCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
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

  async deleteIncomeCategory(id: string): Promise<CategoryDeleteResult | null> {
    const existing = await prisma.incomeCategory.findUnique({ where: { id } });
    if (!existing) return null;

    const usageCount = await prisma.transaction.count({ where: { incomeCategoryId: id } });
    if (usageCount > 0) {
      const item = await prisma.incomeCategory.update({
        where: { id },
        data: { isActive: false },
      });
      return { mode: 'deactivated', usageCount, item: { id: item.id, name: item.name, isActive: item.isActive } };
    }

    await prisma.incomeCategory.delete({ where: { id } });
    return { mode: 'deleted', usageCount: 0, item: { id: existing.id, name: existing.name } };
  }

  async bulkDeleteIncomeCategories(ids: string[]): Promise<CategoryBulkDeleteResult> {
    const items: CategoryBulkDeleteResult['items'] = [];
    for (const id of ids) {
      const result = await this.deleteIncomeCategory(id);
      if (!result) {
        items.push({ id, mode: 'not_found' });
        continue;
      }
      items.push({ id, mode: result.mode, name: result.item.name });
    }
    return this.summarizeBulk(items);
  }

  // ─── Expense Categories ──────────────────────────────────────────────────────

  async listExpenseCategories() {
    return prisma.expenseCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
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

  async deleteExpenseCategory(id: string): Promise<CategoryDeleteResult | null> {
    const existing = await prisma.expenseCategory.findUnique({ where: { id } });
    if (!existing) return null;

    const [txCount, budgetLineCount] = await Promise.all([
      prisma.transaction.count({ where: { expenseCategoryId: id } }),
      prisma.budgetLine.count({ where: { expenseCategoryId: id } }),
    ]);
    const usageCount = txCount + budgetLineCount;

    if (usageCount > 0) {
      const item = await prisma.expenseCategory.update({
        where: { id },
        data: { isActive: false },
      });
      return { mode: 'deactivated', usageCount, item: { id: item.id, name: item.name, isActive: item.isActive } };
    }

    await prisma.expenseCategory.delete({ where: { id } });
    return { mode: 'deleted', usageCount: 0, item: { id: existing.id, name: existing.name } };
  }

  async bulkDeleteExpenseCategories(ids: string[]): Promise<CategoryBulkDeleteResult> {
    const items: CategoryBulkDeleteResult['items'] = [];
    for (const id of ids) {
      const result = await this.deleteExpenseCategory(id);
      if (!result) {
        items.push({ id, mode: 'not_found' });
        continue;
      }
      items.push({ id, mode: result.mode, name: result.item.name });
    }
    return this.summarizeBulk(items);
  }

  private summarizeBulk(items: CategoryBulkDeleteResult['items']): CategoryBulkDeleteResult {
    return {
      deleted: items.filter((i) => i.mode === 'deleted').length,
      deactivated: items.filter((i) => i.mode === 'deactivated').length,
      notFound: items.filter((i) => i.mode === 'not_found').length,
      items,
    };
  }
}
