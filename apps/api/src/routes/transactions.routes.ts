import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { TransactionsController } from '../controllers/transactions.controller.js';
import { CategoriesController } from '../controllers/categories.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listTransactionsSchema,
  createTransactionSchema,
  updateTransactionSchema,
  transactionIdParamSchema,
  approveTransactionSchema,
  rejectTransactionSchema,
  transactionSummarySchema,
  categoryIdParamSchema,
  bulkDeleteTransactionsSchema,
  bulkDeleteCategoriesSchema,
  createIncomeCategorySchema,
  updateIncomeCategorySchema,
  createExpenseCategorySchema,
  updateExpenseCategorySchema,
} from '../schemas/transactions.schemas.js';

const txCtrl = new TransactionsController();
const catCtrl = new CategoriesController();
export const transactionsRoutes = Router();

const FINANCE_ROLES = [SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER];

transactionsRoutes.use(requireAuth);

// ─── Income Categories (before /:id to avoid param capture) ─────────────────

transactionsRoutes.get(
  '/income-categories',
  requireRole(...FINANCE_ROLES),
  (_req, res) => catCtrl.listIncomeCategories(_req, res),
);

transactionsRoutes.post(
  '/income-categories',
  requireRole(...FINANCE_ROLES),
  validate(createIncomeCategorySchema),
  (req, res) => catCtrl.createIncomeCategory(req, res),
);

transactionsRoutes.delete(
  '/income-categories/bulk',
  requireRole(...FINANCE_ROLES),
  validate(bulkDeleteCategoriesSchema),
  (req, res) => catCtrl.bulkDeleteIncomeCategories(req, res),
);
transactionsRoutes.post(
  '/income-categories/bulk-delete',
  requireRole(...FINANCE_ROLES),
  validate(bulkDeleteCategoriesSchema),
  (req, res) => catCtrl.bulkDeleteIncomeCategories(req, res),
);

transactionsRoutes.put(
  '/income-categories/:id',
  requireRole(...FINANCE_ROLES),
  validate(updateIncomeCategorySchema),
  (req, res) => catCtrl.updateIncomeCategory(req, res),
);

transactionsRoutes.delete(
  '/income-categories/:id',
  requireRole(...FINANCE_ROLES),
  validate(categoryIdParamSchema),
  (req, res) => catCtrl.deleteIncomeCategory(req, res),
);

// ─── Expense Categories (before /:id to avoid param capture) ────────────────

transactionsRoutes.get(
  '/expense-categories',
  requireRole(...FINANCE_ROLES),
  (_req, res) => catCtrl.listExpenseCategories(_req, res),
);

transactionsRoutes.post(
  '/expense-categories',
  requireRole(...FINANCE_ROLES),
  validate(createExpenseCategorySchema),
  (req, res) => catCtrl.createExpenseCategory(req, res),
);

transactionsRoutes.delete(
  '/expense-categories/bulk',
  requireRole(...FINANCE_ROLES),
  validate(bulkDeleteCategoriesSchema),
  (req, res) => catCtrl.bulkDeleteExpenseCategories(req, res),
);
transactionsRoutes.post(
  '/expense-categories/bulk-delete',
  requireRole(...FINANCE_ROLES),
  validate(bulkDeleteCategoriesSchema),
  (req, res) => catCtrl.bulkDeleteExpenseCategories(req, res),
);

transactionsRoutes.put(
  '/expense-categories/:id',
  requireRole(...FINANCE_ROLES),
  validate(updateExpenseCategorySchema),
  (req, res) => catCtrl.updateExpenseCategory(req, res),
);

transactionsRoutes.delete(
  '/expense-categories/:id',
  requireRole(...FINANCE_ROLES),
  validate(categoryIdParamSchema),
  (req, res) => catCtrl.deleteExpenseCategory(req, res),
);

// ─── Transactions ────────────────────────────────────────────────────────────

transactionsRoutes.get(
  '/summary',
  requireRole(...FINANCE_ROLES),
  validate(transactionSummarySchema),
  (req, res) => txCtrl.summary(req, res),
);

transactionsRoutes.get(
  '/next-reference',
  requireRole(...FINANCE_ROLES),
  (req, res) => txCtrl.nextReference(req, res),
);

transactionsRoutes.delete(
  '/bulk',
  requireRole(...FINANCE_ROLES),
  validate(bulkDeleteTransactionsSchema),
  (req, res) => txCtrl.bulkRemove(req, res),
);

transactionsRoutes.get(
  '/',
  requireRole(...FINANCE_ROLES),
  validate(listTransactionsSchema),
  (req, res) => txCtrl.list(req, res),
);

transactionsRoutes.get(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(transactionIdParamSchema),
  (req, res) => txCtrl.get(req, res),
);

transactionsRoutes.post(
  '/',
  requireRole(...FINANCE_ROLES),
  validate(createTransactionSchema),
  (req, res) => txCtrl.create(req as never, res),
);

transactionsRoutes.put(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(updateTransactionSchema),
  (req, res) => txCtrl.update(req, res),
);

transactionsRoutes.patch(
  '/:id/approve',
  requireRole(...FINANCE_ROLES),
  validate(approveTransactionSchema),
  (req, res) => txCtrl.approve(req as never, res),
);

transactionsRoutes.patch(
  '/:id/reject',
  requireRole(...FINANCE_ROLES),
  validate(rejectTransactionSchema),
  (req, res) => txCtrl.reject(req, res),
);

transactionsRoutes.delete(
  '/:id',
  requireRole(...FINANCE_ROLES),
  validate(transactionIdParamSchema),
  (req, res) => txCtrl.remove(req, res),
);
