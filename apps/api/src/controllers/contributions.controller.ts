import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { ContributionsService, ContributionTypeNotFoundError, type ContributionListFilters, type ContributionSummaryFilters } from '../services/contributions.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new ContributionsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class ContributionsController {
  async list(req: Request, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 10), 50);

    const filters: ContributionListFilters = { page, pageSize };
    if (typeof req.query.memberId === 'string') filters.memberId = req.query.memberId;
    if (typeof req.query.contributionTypeId === 'string') filters.contributionTypeId = req.query.contributionTypeId;
    if (typeof req.query.status === 'string') filters.status = req.query.status;
    const pm = typeof req.query.periodMonth === 'string' ? Number(req.query.periodMonth) : NaN;
    if (Number.isFinite(pm)) filters.periodMonth = pm;
    const py = typeof req.query.periodYear === 'string' ? Number(req.query.periodYear) : NaN;
    if (Number.isFinite(py)) filters.periodYear = py;

    const result = await service.list(filters);

    return res.json({ ...ok(result.items, 'Contributions'), pagination: result.pagination });
  }

  async summary(req: Request, res: Response) {
    const filters: ContributionSummaryFilters = {};
    if (typeof req.query.contributionTypeId === 'string') filters.contributionTypeId = req.query.contributionTypeId;
    const pm = typeof req.query.periodMonth === 'string' ? Number(req.query.periodMonth) : NaN;
    if (Number.isFinite(pm)) filters.periodMonth = pm;
    const py = typeof req.query.periodYear === 'string' ? Number(req.query.periodYear) : NaN;
    if (Number.isFinite(py)) filters.periodYear = py;

    const data = await service.summary(filters);

    return res.json(ok(data, 'Contribution summary'));
  }

  async overdue(_req: Request, res: Response) {
    const data = await service.overdue();
    return res.json(ok(data, 'Overdue contributions'));
  }

  async nextReceiptNumber(_req: Request, res: Response) {
    const value = await service.previewNextReceiptNumber();
    return res.json(ok({ receiptNumber: value }, 'Next receipt number'));
  }

  async get(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const contribution = await service.getById(id);
    if (!contribution) return res.status(404).json({ success: false, data: null, message: 'Contribution not found' });

    return res.json(ok(contribution, 'Contribution'));
  }

  async create(req: Request, res: Response) {
    const user = (req as AuthedRequest).user;
    const body = req.body as Record<string, unknown>;
    const created = await service.create(body as never, user.id);
    return res.status(201).json(ok(created, 'Contribution created'));
  }

  async update(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const body = req.body as Record<string, unknown>;
    const updated = await service.update(id, body as never);

    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Contribution not found' });
    return res.json(ok(updated, 'Contribution updated'));
  }

  async bulkUpdateStatus(req: Request, res: Response) {
    const { ids, status } = req.body as { ids: string[]; status: string };
    const result = await service.bulkUpdateStatus(ids, status);
    return res.json(ok(result, `Updated ${result.count} contribution(s)`));
  }

  async remove(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const deleted = await service.remove(id);
    if (!deleted) return res.status(404).json({ success: false, data: null, message: 'Contribution not found' });

    return res.json(ok(deleted, 'Contribution deleted'));
  }

  async bulkRemove(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkDelete(ids);
    return res.json(ok(result, `Deleted ${result.count} contribution(s)`));
  }

  async generateDues(req: Request, res: Response) {
    const { month, year, contributionTypeId } = req.body as {
      month: number;
      year: number;
      contributionTypeId: string;
    };

    try {
      const result = await service.generateDues(month, year, contributionTypeId);
      return res.status(201).json(ok(result, `Generated ${result.created} due(s)`));
    } catch (err) {
      if (err instanceof ContributionTypeNotFoundError) {
        return res.status(404).json({ success: false, data: null, message: err.message });
      }
      throw err;
    }
  }
}
