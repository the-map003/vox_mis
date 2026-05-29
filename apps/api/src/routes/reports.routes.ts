import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { ReportsController } from '../controllers/reports.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  financialSummarySchema,
  contributionsReportSchema,
  attendanceReportSchema,
  budgetPerformanceSchema,
} from '../schemas/reports.schemas.js';

const controller = new ReportsController();
export const reportsRoutes = Router();

const reportRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.CHOIR_PRESIDENT,
  SystemRole.TREASURER,
  SystemRole.SECRETARY,
] as const;

reportsRoutes.use(requireAuth);

reportsRoutes.get(
  '/financial-summary',
  requireRole(...reportRoles),
  validate(financialSummarySchema),
  (req, res) => controller.financialSummary(req as never, res),
);

reportsRoutes.get(
  '/income-statement',
  requireRole(...reportRoles),
  validate(financialSummarySchema),
  (req, res) => controller.incomeStatement(req as never, res),
);

reportsRoutes.get(
  '/contributions',
  requireRole(...reportRoles),
  validate(contributionsReportSchema),
  (req, res) => controller.contributions(req as never, res),
);

reportsRoutes.get(
  '/attendance',
  requireRole(...reportRoles),
  validate(attendanceReportSchema),
  (req, res) => controller.attendance(req as never, res),
);

reportsRoutes.get('/members', requireRole(...reportRoles), (req, res) =>
  controller.members(req as never, res),
);

reportsRoutes.get(
  '/budget-performance',
  requireRole(...reportRoles),
  validate(budgetPerformanceSchema),
  (req, res) => controller.budgetPerformance(req as never, res),
);

reportsRoutes.get(
  '/period-tables',
  requireRole(...reportRoles),
  validate(financialSummarySchema),
  (req, res) => controller.periodTables(req as never, res),
);
