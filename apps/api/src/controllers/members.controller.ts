import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { MembersService } from '../services/members.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';
import { assertMemberRecordAccess } from '../utils/memberAccess.js';

const service = new MembersService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class MembersController {
  async list(req: Request, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 10), 50);
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const voicePart = typeof req.query.voicePart === 'string' ? req.query.voicePart : undefined;
    const departmentId = typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined;
    const year = typeof req.query.year === 'string' ? Number(req.query.year) : undefined;

    const filters: {
      page: number;
      pageSize: number;
      q?: string;
      status?: string;
      voicePart?: string;
      departmentId?: string;
      year?: number;
    } = { page, pageSize };
    if (q) filters.q = q;
    if (status) filters.status = status;
    if (voicePart) filters.voicePart = voicePart;
    if (departmentId) filters.departmentId = departmentId;
    if (typeof year === 'number' && Number.isFinite(year)) filters.year = year;

    const result = await service.list(filters);

    return res.json({ ...ok(result.items, 'Members'), pagination: result.pagination });
  }

  async stats(_req: Request, res: Response) {
    return res.json(ok(await service.stats(), 'Member stats'));
  }

  async get(req: AuthedRequest, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    if (!(await assertMemberRecordAccess(req, res, id))) return;
    const data = await service.getById(id);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(data, 'Member'));
  }

  async create(req: Request, res: Response) {
    const body = req.body as Record<string, unknown>;
    const { accountEmail, role, tempPassword, ...member } = body;
    const created = await service.create({
      member,
      accountEmail: accountEmail as string,
      role: role as never,
      tempPassword: tempPassword as string,
    });
    return res.status(201).json(ok(created, 'Member created'));
  }

  async update(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const body = req.body as Record<string, unknown>;
    const { accountEmail, role, tempPassword, ...member } = body;
    const account: { email?: string; role?: unknown; tempPassword?: string } = {};
    if (typeof accountEmail === 'string') account.email = accountEmail;
    if (typeof role === 'string') account.role = role;
    if (typeof tempPassword === 'string') account.tempPassword = tempPassword;
    const updated = await service.update(id, {
      member,
      account: account as never,
    });
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(updated, 'Member updated'));
  }

  async setStatus(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const { status } = req.body as { status: string };
    const updated = await service.setStatus(id, status);
    return res.json(ok(updated, 'Status updated'));
  }

  async remove(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const updated = await service.softDelete(id);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(updated, 'Member archived'));
  }

  async bulkRemove(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkSoftDelete(ids);
    return res.json(ok(result, 'Members archived'));
  }

  async permanentRemove(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const result = await service.hardDelete(id);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(result, 'Member permanently deleted'));
  }

  async bulkPermanentRemove(req: Request, res: Response) {
    const { ids } = req.body as { ids: string[] };
    const result = await service.bulkHardDelete(ids);
    return res.json(ok(result, 'Members permanently deleted'));
  }

  async contributions(req: AuthedRequest, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    if (!(await assertMemberRecordAccess(req, res, id))) return;
    return res.json(ok(await service.contributions(id), 'Contributions'));
  }

  async attendance(req: AuthedRequest, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    if (!(await assertMemberRecordAccess(req, res, id))) return;
    return res.json(ok(await service.attendance(id), 'Attendance'));
  }

  async uploadPhoto(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) {
      return res.status(400).json({ success: false, data: null, message: 'Photo file is required' });
    }

    const updated = await service.setPhoto(id, file.mimetype);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(updated, 'Photo uploaded'));
  }

  async deletePhoto(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const updated = await service.removePhoto(id);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(updated, 'Photo removed'));
  }

  async regenerateQr(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const updated = await service.regenerateQr(id);
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(updated, 'QR regenerated'));
  }
}

