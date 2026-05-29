import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { DepartmentsController } from '../controllers/departments.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listDepartmentsSchema,
  createDepartmentSchema,
  updateDepartmentSchema,
  departmentIdParamSchema,
} from '../schemas/departments.schemas.js';

const controller = new DepartmentsController();
export const departmentsRoutes = Router();

/** Same roles as GET /members — needed for filters and member forms. */
const departmentReadRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.CHOIR_PRESIDENT,
  SystemRole.SECRETARY,
  SystemRole.TREASURER,
  SystemRole.CHOIR_TRAINER,
  SystemRole.DEPARTMENT_LEADER,
] as const;

const departmentManageRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.CHOIR_PRESIDENT,
  SystemRole.SECRETARY,
] as const;

departmentsRoutes.use(requireAuth);

departmentsRoutes.get(
  '/',
  requireRole(...departmentReadRoles),
  validate(listDepartmentsSchema),
  (req, res) => controller.list(req, res),
);

departmentsRoutes.get(
  '/:id',
  requireRole(...departmentReadRoles),
  validate(departmentIdParamSchema),
  (req, res) => controller.get(req, res),
);

departmentsRoutes.post(
  '/',
  requireRole(...departmentManageRoles),
  validate(createDepartmentSchema),
  (req, res) => controller.create(req, res),
);

departmentsRoutes.put(
  '/:id',
  requireRole(...departmentManageRoles),
  validate(updateDepartmentSchema),
  (req, res) => controller.update(req, res),
);

departmentsRoutes.delete(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(departmentIdParamSchema),
  (req, res) => controller.remove(req, res),
);
