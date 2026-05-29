import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { EventsService } from '../services/events.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new EventsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class EventsController {
  async list(req: Request, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 10), 50);
    const upcoming = req.query.upcoming === 'true';

    const filters: {
      page: number;
      pageSize: number;
      type?: string;
      dateFrom?: string;
      dateTo?: string;
      upcoming?: boolean;
    } = { page, pageSize };
    if (typeof req.query.type === 'string') filters.type = req.query.type;
    if (typeof req.query.dateFrom === 'string') filters.dateFrom = req.query.dateFrom;
    if (typeof req.query.dateTo === 'string') filters.dateTo = req.query.dateTo;
    if (upcoming) filters.upcoming = true;

    const result = await service.list(filters);
    return res.json({ ...ok(result.items, 'Events'), pagination: result.pagination });
  }

  async calendar(req: Request, res: Response) {
    const now = new Date();
    const year = toInt(req.query.year, now.getFullYear());
    const month = toInt(req.query.month, now.getMonth() + 1);

    const result = await service.calendar(year, month);
    return res.json(ok(result, 'Calendar events'));
  }

  async get(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const data = await service.getById(id);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(data, 'Event'));
  }

  async create(req: Request, res: Response) {
    const user = (req as AuthedRequest).user;
    const created = await service.create(req.body, user.id);
    return res.status(201).json(ok(created, 'Event created'));
  }

  async update(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const updated = await service.update(id, req.body);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(updated, 'Event updated'));
  }

  async delete(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const deleted = await service.delete(id);
    if (!deleted) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(deleted, 'Event deleted'));
  }

  async bulkRemove(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkDelete(ids);
    return res.json(ok(result, `Deleted ${result.count} event(s)`));
  }
}
