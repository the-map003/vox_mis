import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { CategoriesService } from '../services/categories.service.js';

const service = new CategoriesService();

function paramId(params: Request['params']): string | null {
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return id || null;
}

function deleteMessage(result: { mode: 'deleted' | 'deactivated'; usageCount: number }, kind: string) {
  if (result.mode === 'deleted') return `${kind} category deleted`;
  return `${kind} category hidden (${result.usageCount} record(s) still reference it)`;
}

function bulkMessage(result: { deleted: number; deactivated: number; notFound: number }, kind: string) {
  const parts: string[] = [];
  if (result.deleted) parts.push(`${result.deleted} deleted`);
  if (result.deactivated) parts.push(`${result.deactivated} hidden (in use)`);
  if (result.notFound) parts.push(`${result.notFound} not found`);
  return parts.length ? `${kind} categories: ${parts.join(', ')}` : `No ${kind} categories processed`;
}

export class CategoriesController {
  // ─── Income Categories ───────────────────────────────────────────────────────

  async listIncomeCategories(_req: Request, res: Response) {
    const data = await service.listIncomeCategories();
    return res.json(ok(data, 'Income categories'));
  }

  async createIncomeCategory(req: Request, res: Response) {
    const { name, description } = req.body as { name: string; description?: string };
    const created = await service.createIncomeCategory({
      name,
      ...(description !== undefined ? { description } : {}),
    });
    return res.status(201).json(ok(created, 'Income category created'));
  }

  async updateIncomeCategory(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const body = req.body as { name?: string; description?: string; isActive?: boolean };
    const updated = await service.updateIncomeCategory(id, body);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Income category not found' });
    return res.json(ok(updated, 'Income category updated'));
  }

  async deleteIncomeCategory(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const result = await service.deleteIncomeCategory(id);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Income category not found' });
    return res.json(ok(result, deleteMessage(result, 'Income')));
  }

  async bulkDeleteIncomeCategories(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkDeleteIncomeCategories(ids);
    return res.json(ok(result, bulkMessage(result, 'Income')));
  }

  // ─── Expense Categories ──────────────────────────────────────────────────────

  async listExpenseCategories(_req: Request, res: Response) {
    const data = await service.listExpenseCategories();
    return res.json(ok(data, 'Expense categories'));
  }

  async createExpenseCategory(req: Request, res: Response) {
    const { name, description } = req.body as { name: string; description?: string };
    const created = await service.createExpenseCategory({
      name,
      ...(description !== undefined ? { description } : {}),
    });
    return res.status(201).json(ok(created, 'Expense category created'));
  }

  async updateExpenseCategory(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const body = req.body as { name?: string; description?: string; isActive?: boolean };
    const updated = await service.updateExpenseCategory(id, body);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Expense category not found' });
    return res.json(ok(updated, 'Expense category updated'));
  }

  async deleteExpenseCategory(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const result = await service.deleteExpenseCategory(id);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Expense category not found' });
    return res.json(ok(result, deleteMessage(result, 'Expense')));
  }

  async bulkDeleteExpenseCategories(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkDeleteExpenseCategories(ids);
    return res.json(ok(result, bulkMessage(result, 'Expense')));
  }
}
