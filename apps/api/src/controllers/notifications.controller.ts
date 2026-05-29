import type { Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { NotificationsService, type NotificationListFilters } from '../services/notifications.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new NotificationsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class NotificationsController {
  async list(req: AuthedRequest, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 20), 50);

    const filters: NotificationListFilters = { page, pageSize };
    if (req.query.unread === 'true') filters.unread = true;
    else if (req.query.unread === 'false') filters.unread = false;
    if (typeof req.query.type === 'string') filters.type = req.query.type;

    const result = await service.list(req.user.id, filters);
    return res.json({ ...ok(result.items, 'Notifications'), pagination: result.pagination });
  }

  async markRead(req: AuthedRequest, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const notification = await service.markRead(id, req.user.id);
    if (!notification)
      return res.status(404).json({ success: false, data: null, message: 'Notification not found' });
    return res.json(ok(notification, 'Marked as read'));
  }

  async markAllRead(req: AuthedRequest, res: Response) {
    const result = await service.markAllRead(req.user.id);
    return res.json(ok(result, 'All notifications marked as read'));
  }

  async delete(req: AuthedRequest, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const notification = await service.delete(id, req.user.id);
    if (!notification)
      return res.status(404).json({ success: false, data: null, message: 'Notification not found' });
    return res.json(ok(notification, 'Notification deleted'));
  }

  async broadcast(req: AuthedRequest, res: Response) {
    const { title, message, targetRole } = req.body as {
      title: string;
      message: string;
      targetRole?: string;
    };
    const result = await service.broadcast(title, message, targetRole as never);
    return res.status(201).json(ok(result, 'Broadcast sent'));
  }
}
