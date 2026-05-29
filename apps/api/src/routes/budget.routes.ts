import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { BudgetController } from '../controllers/budget.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listBudgetsSchema,
  createBudgetSchema,
  updateBudgetSchema,
  budgetIdParamSchema,
  budgetStatusSchema,
  createBudgetLineSchema,
  updateBudgetLineSchema,
  budgetLineParamSchema,
} from '../schemas/budget.schemas.js';

const controller = new BudgetController();
export const budgetRoutes = Router();

/** Full finance management: budgets, transactions, contributions recording, etc. */
const FINANCE_ROLES = [SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER];

budgetRoutes.use(requireAuth);

// Static routes before parameterised ones

budgetRoutes.get(
  '/active',
  requireRole(...FINANCE_ROLES),
  (_req, res) => controller.getActive(_req, res),
);

budgetRoutes.get(
  '/',
  requireRole(...FINANCE_ROLES),
  validate(listBudgetsSchema),
  (req, res) => controller.list(req, res),
);

budgetRoutes.post(
  '/',
  requireRole(...FINANCE_ROLES),
  validate(createBudgetSchema),
  (req, res) => controller.create(req as never, res),
);

budgetRoutes.get(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(budgetIdParamSchema),
  (req, res) => controller.get(req, res),
);

budgetRoutes.get(
  '/:id/variance',
  requireRole(...FINANCE_ROLES),
  validate(budgetIdParamSchema),
  (req, res) => controller.getVariance(req, res),
);

budgetRoutes.put(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(updateBudgetSchema),
  (req, res) => controller.update(req, res),
);

budgetRoutes.patch(
  '/:id/status',
  requireRole(...FINANCE_ROLES),
  validate(budgetStatusSchema),
  (req, res) => controller.setStatus(req as never, res),
);

budgetRoutes.delete(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(budgetIdParamSchema),
  (req, res) => controller.remove(req, res),
);

// ─── Budget Lines ───────────────────────────────────────────────────────────

budgetRoutes.post(
  '/:id/lines',
  requireRole(...FINANCE_ROLES),
  validate(createBudgetLineSchema),
  (req, res) => controller.addLine(req, res),
);

budgetRoutes.put(
  '/:id/lines/:lineId',
  requireRole(...FINANCE_ROLES),
  validate(updateBudgetLineSchema),
  (req, res) => controller.updateLine(req, res),
);

budgetRoutes.delete(
  '/:id/lines/:lineId',
  requireRole(...FINANCE_ROLES),
  validate(budgetLineParamSchema),
  (req, res) => controller.removeLine(req, res),
);
