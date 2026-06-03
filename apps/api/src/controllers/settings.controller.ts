import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import { ok } from '../utils/apiResponse.js';
import { SettingsService, type AuditLogFilters } from '../services/settings.service.js';
import { emailService } from '../services/email.service.js';
import { logger } from '../utils/logger.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';

const service = new SettingsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class SettingsController {
  async getOrgSettings(_req: Request, res: Response) {
    const settings = await service.getOrgSettings();
    return res.json(ok(settings, 'Organization settings'));
  }

  async updateOrgSettings(req: Request, res: Response) {
    const settings = await service.updateOrgSettings(req.body);
    return res.json(ok(settings, 'Organization settings updated'));
  }

  async listUsers(_req: Request, res: Response) {
    const users = await service.listUsers();
    return res.json(ok(users, 'Users'));
  }

  async inviteUser(req: Request, res: Response) {
    const { email, role } = req.body as { email: string; role: string };
    const result = await service.inviteUser(email, role as never);

    const loginUrl = `${(env.FRONTEND_URL ?? 'http://localhost:3000').replace(/\/$/, '')}/login`;
    const mail = await emailService.sendUserInvite(result.user.email, result.tempPassword, loginUrl);
    if (!mail.sent) {
      logger.warn('Invite email was not sent', {
        email: result.user.email,
        reason: 'reason' in mail ? mail.reason : 'unknown',
      });
    }

    const data =
      env.NODE_ENV === 'production'
        ? { user: result.user, emailSent: mail.sent }
        : { user: result.user, tempPassword: result.tempPassword, emailSent: mail.sent };

    return res.status(201).json(ok(data, mail.sent ? 'User invited — email sent' : 'User invited — email not sent (check SMTP)'));
  }

  async changeUserRole(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const { role } = req.body as { role: string };
    const user = await service.changeUserRole(id, role as never);
    return res.json(ok(user, 'User role updated'));
  }

  async deactivateUser(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const user = await service.deactivateUser(id);
    return res.json(ok(user, 'User deactivated'));
  }

  async listAuditLogs(req: AuthedRequest, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 20), 100);

    const filters: AuditLogFilters = { page, pageSize };
    if (typeof req.query.entity === 'string') filters.entity = req.query.entity;
    if (typeof req.query.userId === 'string') filters.userId = req.query.userId;
    if (typeof req.query.dateFrom === 'string') filters.dateFrom = req.query.dateFrom;
    if (typeof req.query.dateTo === 'string') filters.dateTo = req.query.dateTo;

    const result = await service.listAuditLogs(filters);
    return res.json({ ...ok(result.items, 'Audit logs'), pagination: result.pagination });
  }

  async listContributionTypes(_req: Request, res: Response) {
    const types = await service.listContributionTypes();
    return res.json(ok(types, 'Contribution types'));
  }

  async createContributionType(req: Request, res: Response) {
    const ct = await service.createContributionType(req.body);
    return res.status(201).json(ok(ct, 'Contribution type created'));
  }

  async updateContributionType(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const ct = await service.updateContributionType(id, req.body);
    return res.json(ok(ct, 'Contribution type updated'));
  }

  async deleteContributionType(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const result = await service.deleteContributionType(id);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Contribution type not found' });
    const message =
      result.mode === 'deleted'
        ? 'Contribution type deleted'
        : `Contribution type deactivated (${result.usageCount} contribution(s) use it)`;
    return res.json(ok(result, message));
  }

  async listIncomeCategories(_req: Request, res: Response) {
    const cats = await service.listIncomeCategories();
    return res.json(ok(cats, 'Income categories'));
  }

  async listExpenseCategories(_req: Request, res: Response) {
    const cats = await service.listExpenseCategories();
    return res.json(ok(cats, 'Expense categories'));
  }
}
