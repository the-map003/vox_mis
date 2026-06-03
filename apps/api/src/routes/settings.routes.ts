import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { SettingsController } from '../controllers/settings.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  updateOrgSettingsSchema,
  inviteUserSchema,
  changeUserRoleSchema,
  deactivateUserSchema,
  listAuditLogsSchema,
  createContributionTypeSchema,
  updateContributionTypeSchema,
  contributionTypeIdParamSchema,
} from '../schemas/settings.schemas.js';

const controller = new SettingsController();
export const settingsRoutes = Router();

settingsRoutes.use(requireAuth);

// Organization settings
settingsRoutes.get(
  '/organization',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  (req, res) => controller.getOrgSettings(req, res),
);
settingsRoutes.put(
  '/organization',
  requireRole(SystemRole.SUPER_ADMIN),
  validate(updateOrgSettingsSchema),
  (req, res) => controller.updateOrgSettings(req, res),
);

// User management
settingsRoutes.get(
  '/users',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  (req, res) => controller.listUsers(req, res),
);
settingsRoutes.post(
  '/users/invite',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(inviteUserSchema),
  (req, res) => controller.inviteUser(req, res),
);
settingsRoutes.patch(
  '/users/:id/role',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(changeUserRoleSchema),
  (req, res) => controller.changeUserRole(req, res),
);
settingsRoutes.patch(
  '/users/:id/deactivate',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(deactivateUserSchema),
  (req, res) => controller.deactivateUser(req, res),
);

// Audit logs
settingsRoutes.get(
  '/audit-logs',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(listAuditLogsSchema),
  (req, res) => controller.listAuditLogs(req as never, res),
);

// Contribution types
settingsRoutes.get(
  '/contribution-types',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  (req, res) => controller.listContributionTypes(req, res),
);
settingsRoutes.post(
  '/contribution-types',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(createContributionTypeSchema),
  (req, res) => controller.createContributionType(req, res),
);
settingsRoutes.put(
  '/contribution-types/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(updateContributionTypeSchema),
  (req, res) => controller.updateContributionType(req, res),
);
settingsRoutes.delete(
  '/contribution-types/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(contributionTypeIdParamSchema),
  (req, res) => controller.deleteContributionType(req, res),
);

// Financial categories (read-only via settings)
settingsRoutes.get(
  '/income-categories',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  (req, res) => controller.listIncomeCategories(req, res),
);
settingsRoutes.get(
  '/expense-categories',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  (req, res) => controller.listExpenseCategories(req, res),
);
