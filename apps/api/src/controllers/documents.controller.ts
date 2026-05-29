import type { Request, Response } from 'express';
import { z } from 'zod';
import { ok } from '../utils/apiResponse.js';
import { DocumentsService } from '../services/documents.service.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';
import { parseVisibleToRoles } from '../utils/documentPermissions.js';

const service = new DocumentsService();

const categoryEnum = z.enum(['FINANCIAL', 'MUSICAL', 'ADMINISTRATIVE', 'EVENT', 'MEMBER', 'OTHER']);

const createBodySchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  category: categoryEnum,
  fileUrl: z.string().min(1),
  fileName: z.string().min(1),
  fileSize: z.coerce.number().int().nonnegative(),
  mimeType: z.string().min(1),
  isPublic: z.coerce.boolean().optional(),
  tags: z.array(z.string()).optional(),
  visibleToRoles: z.array(z.string()).optional(),
});

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function viewerFrom(req: Request) {
  const user = (req as AuthedRequest).user;
  return { id: user.id, role: user.role };
}

export class DocumentsController {
  async list(req: Request, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 12), 50);

    const filters: {
      page: number;
      pageSize: number;
      category?: string;
      search?: string;
      tags?: string[];
    } = { page, pageSize };
    if (typeof req.query.category === 'string') filters.category = req.query.category;
    if (typeof req.query.search === 'string') filters.search = req.query.search;
    if (typeof req.query.tags === 'string') filters.tags = req.query.tags.split(',').filter(Boolean);

    const result = await service.list(filters, viewerFrom(req));
    return res.json({ ...ok(result.items, 'Documents'), pagination: result.pagination });
  }

  async get(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const data = await service.getById(id, viewerFrom(req));
    if (data === 'forbidden') {
      return res.status(403).json({ success: false, data: null, message: 'You cannot view this document' });
    }
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Document not found' });
    return res.json(ok(data, 'Document'));
  }

  async create(req: Request, res: Response) {
    const user = (req as AuthedRequest).user;
    const file = req.file as Express.Multer.File | undefined;

    if (file) {
      const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return res.status(400).json({ success: false, data: null, message: 'Title is required' });
      }
      const categoryParsed = categoryEnum.safeParse(req.body.category ?? 'OTHER');
      if (!categoryParsed.success) {
        return res.status(400).json({ success: false, data: null, message: 'Invalid category' });
      }
      const tags =
        typeof req.body.tags === 'string'
          ? req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
          : Array.isArray(req.body.tags)
            ? req.body.tags.map(String)
            : [];
      const visibleToRoles = parseVisibleToRoles(req.body.visibleToRoles);

      const created = await service.createFromUploadedFile(
        file,
        {
          title,
          description: typeof req.body.description === 'string' ? req.body.description : undefined,
          category: categoryParsed.data,
          tags,
          visibleToRoles,
        },
        user.id,
      );
      return res.status(201).json(ok({ ...created, canDelete: true }, 'Document created'));
    }

    const parsed = createBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        data: null,
        message: parsed.error.issues.map((i) => i.message).join('; '),
      });
    }

    const created = await service.create(
      {
        ...parsed.data,
        visibleToRoles: parsed.data.visibleToRoles ?? [],
      },
      user.id,
    );
    return res.status(201).json(ok({ ...created, canDelete: true }, 'Document created'));
  }

  async update(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const updated = await service.update(id, req.body, viewerFrom(req));
    if (updated === 'forbidden') {
      return res.status(403).json({ success: false, data: null, message: 'Forbidden' });
    }
    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Document not found' });
    return res.json(ok(updated, 'Document updated'));
  }

  async delete(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });
    const deleted = await service.delete(id, viewerFrom(req));
    if (deleted === 'forbidden') {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'You can only delete your own documents. Admins and the President can delete any document.',
      });
    }
    if (!deleted) return res.status(404).json({ success: false, data: null, message: 'Document not found' });
    return res.json(ok(deleted, 'Document deleted'));
  }
}
