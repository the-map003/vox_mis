import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { DepartmentsService, DepartmentHasActiveMembersError } from '../services/departments.service.js';

const service = new DepartmentsService();

export class DepartmentsController {
  async list(req: Request, res: Response) {
    const filters: { isActive?: boolean } = {};
    if (req.query.isActive === 'true') filters.isActive = true;
    else if (req.query.isActive === 'false') filters.isActive = false;

    const departments = await service.list(filters);
    return res.json(ok(departments, 'Departments'));
  }

  async get(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const department = await service.getById(id);
    if (!department) return res.status(404).json({ success: false, data: null, message: 'Department not found' });

    return res.json(ok(department, 'Department'));
  }

  async create(req: Request, res: Response) {
    const body = req.body as { name: string; description?: string; leaderId?: string };
    const created = await service.create(body);
    return res.status(201).json(ok(created, 'Department created'));
  }

  async update(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    const body = req.body as { name?: string; description?: string | null; leaderId?: string | null; isActive?: boolean };
    const updated = await service.update(id, body);

    if (!updated) return res.status(404).json({ success: false, data: null, message: 'Department not found' });
    return res.json(ok(updated, 'Department updated'));
  }

  async remove(req: Request, res: Response) {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id) return res.status(400).json({ success: false, data: null, message: 'Missing id' });

    try {
      await service.delete(id);
      return res.json(ok(null, 'Department deleted'));
    } catch (err) {
      if (err instanceof DepartmentHasActiveMembersError) {
        return res.status(409).json({ success: false, data: null, message: err.message });
      }
      throw err;
    }
  }
}
