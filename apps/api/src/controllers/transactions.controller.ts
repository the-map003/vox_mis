import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { TransactionsService, type TransactionListFilters } from '../services/transactions.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new TransactionsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function paramId(params: Request['params']): string | null {
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return id || null;
}

export class TransactionsController {
  async list(req: Request, res: Response) {
    const q = req.query;
    const page = toInt(q.page, 1);
    const pageSize = Math.min(toInt(q.pageSize, 20), 100);

    const filters: TransactionListFilters = { page, pageSize };
    if (typeof q.type === 'string') filters.type = q.type as 'INCOME' | 'EXPENSE';
    if (typeof q.dateFrom === 'string') filters.dateFrom = q.dateFrom;
    if (typeof q.dateTo === 'string') filters.dateTo = q.dateTo;
    if (typeof q.incomeCategoryId === 'string') filters.incomeCategoryId = q.incomeCategoryId;
    if (typeof q.expenseCategoryId === 'string') filters.expenseCategoryId = q.expenseCategoryId;
    if (typeof q.budgetLineId === 'string') filters.budgetLineId = q.budgetLineId;
    if (q.isApproved === 'true') filters.isApproved = true;
    else if (q.isApproved === 'false') filters.isApproved = false;

    const result = await service.list(filters);
    return res.json({ ...ok(result.items, 'Transactions'), pagination: result.pagination });
  }

  async nextReference(req: Request, res: Response) {
    const type = req.query.type === 'EXPENSE' ? 'EXPENSE' : 'INCOME';
    const reference = await service.previewNextReference(type);
    return res.json(ok({ reference, type }, 'Next transaction reference'));
  }

  async summary(req: Request, res: Response) {
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;
    const data = await service.summary(dateFrom, dateTo);
    return res.json(ok(data, 'Transaction summary'));
  }

  async get(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const data = await service.getById(id);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Transaction not found' });
    return res.json(ok(data, 'Transaction'));
  }

  async create(req: AuthedRequest, res: Response) {
    const body = req.body as {
      type: 'INCOME' | 'EXPENSE';
      amount: number;
      description: string;
      date: string;
      reference?: string;
      incomeCategoryId?: string;
      expenseCategoryId?: string;
      budgetLineId?: string;
    };
    const created = await service.create(body, req.user.id);
    return res.status(201).json(ok(created, 'Transaction created'));
  }

  async update(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const body = req.body as Record<string, unknown>;
    const updated = await service.update(id, body as never);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Transaction not found' });
    return res.json(ok(updated, 'Transaction updated'));
  }

  async approve(req: AuthedRequest, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const approved = await service.approve(id, req.user.id);
    if (!approved) return res.status(404).json({ success: false, data: null, message: 'Transaction not found' });
    return res.json(ok(approved, 'Transaction approved'));
  }

  async reject(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const { rejectionReason } = req.body as { rejectionReason: string };
    const rejected = await service.reject(id, rejectionReason);
    if (!rejected) return res.status(404).json({ success: false, data: null, message: 'Transaction not found' });
    return res.json(ok(rejected, 'Transaction rejected'));
  }

  async remove(req: Request, res: Response) {
    const id = paramId(req.params);
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const deleted = await service.softDelete(id);
    if (!deleted) return res.status(404).json({ success: false, data: null, message: 'Transaction not found' });
    return res.json(ok(deleted, 'Transaction deleted'));
  }

  async bulkRemove(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkDelete(ids);
    return res.json(ok(result, `Deleted ${result.count} transaction(s)`));
  }
}
