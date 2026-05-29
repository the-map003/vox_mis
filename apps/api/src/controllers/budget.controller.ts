import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { BudgetService } from '../services/budget.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new BudgetService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function paramId(params: Request['params']): string | null {
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return id || null;
}

export class BudgetController {
  async list(req: Request, res: Response) {
    const q = req.query;
    const page = toInt(q.page, 1);
    const pageSize = Math.min(toInt(q.pageSize, 20), 100);

    const filters: { page: number; pageSize: number; status?: string; fiscalYear?: number } = { page, pageSize };
    if (typeof q.status === 'string') filters.status = q.status;
    const fy = typeof q.fiscalYear === 'string' ? Number(q.fiscalYear) : undefined;
    if (fy && Number.isFinite(fy)) filters.fiscalYear = fy;

    const result = await service.list(filters);
    return res.json({ ...ok(result.items, 'Budgets'), pagination: result.pagination });
  }

  async getActive(_req: Request, res: Response) {
    const data = await service.getActive();
    if (!data) return res.status(404).json({ success: false, data: null, message: 'No active budget found' });
    return res.json(ok(data, 'Active budget'));
  }

  async get(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const data = await service.getById(id);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.json(ok(data, 'Budget'));
  }

  async getVariance(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const data = await service.getVariance(id);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.json(ok(data, 'Budget variance'));
  }

  async create(req: AuthedRequest, res: Response) {
    const body = req.body as {
      name: string;
      fiscalYear: number;
      startDate: string;
      endDate: string;
      totalAmount: number;
      notes?: string;
    };
    const created = await service.create(body, req.user.id);
    return res.status(201).json(ok(created, 'Budget created'));
  }

  async update(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const body = req.body as Record<string, unknown>;
    const updated = await service.update(id, body as never);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.json(ok(updated, 'Budget updated'));
  }

  async setStatus(req: AuthedRequest, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const { status } = req.body as { status: string };
    const updated = await service.setStatus(id, status, req.user.id);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.json(ok(updated, 'Budget status updated'));
  }

  async addLine(req: Request, res: Response) {
    const budgetId = paramId(req.params);
    if (!budgetId) return res.status(400).json({ success: false, data: null, message: 'Missing budget id' });
    const body = req.body as {
      expenseCategoryId: string;
      description?: string;
      allocatedAmount: number;
    };
    const line = await service.addLine(budgetId, body);
    if (!line) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.status(201).json(ok(line, 'Budget line added'));
  }

  async updateLine(req: Request, res: Response) {
    const budgetId = paramId(req.params);
    const lineId = Array.isArray(req.params.lineId) ? req.params.lineId[0] : req.params.lineId;
    if (!budgetId || !lineId) {
      return res.status(400).json({ success: false, data: null, message: 'Missing parameters' });
    }
    const body = req.body as Record<string, unknown>;
    const updated = await service.updateLine(budgetId, lineId, body as never);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Budget line not found' });
    return res.json(ok(updated, 'Budget line updated'));
  }

  async removeLine(req: Request, res: Response) {
    const budgetId = paramId(req.params);
    const lineId = Array.isArray(req.params.lineId) ? req.params.lineId[0] : req.params.lineId;
    if (!budgetId || !lineId) {
      return res.status(400).json({ success: false, data: null, message: 'Missing parameters' });
    }
    const removed = await service.removeLine(budgetId, lineId);
    if (!removed) return res.status(404).json({ success: false, data: null, message: 'Budget line not found' });
    return res.json(ok(removed, 'Budget line removed'));
  }

  async remove(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const deleted = await service.remove(id);
    if (!deleted) return res.status(404).json({ success: false, data: null, message: 'Budget not found' });
    return res.json(ok(deleted, 'Budget deleted'));
  }
}
