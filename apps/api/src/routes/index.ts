import { Router } from 'express';
import { authRoutes } from './auth.routes.js';
import { membersRoutes } from './members.routes.js';
import { departmentsRoutes } from './departments.routes.js';
import { contributionsRoutes } from './contributions.routes.js';
import { transactionsRoutes } from './transactions.routes.js';
import { budgetRoutes } from './budget.routes.js';
import { eventsRoutes } from './events.routes.js';
import { attendanceRoutes } from './attendance.routes.js';
import { documentsRoutes } from './documents.routes.js';
import { notificationsRoutes } from './notifications.routes.js';
import { settingsRoutes } from './settings.routes.js';
import { reportsRoutes } from './reports.routes.js';
import { suggestionsRoutes } from './suggestions.routes.js';

export const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/members', membersRoutes);
routes.use('/departments', departmentsRoutes);
routes.use('/contributions', contributionsRoutes);
routes.use('/transactions', transactionsRoutes);

// Category routes also accessible at top level for convenience
import { CategoriesController } from '../controllers/categories.controller.js';
import { requireAuth as _ra } from '../middleware/auth.middleware.js';
const _catCtrl = new CategoriesController();
routes.get('/income-categories', _ra, (_req, res) => _catCtrl.listIncomeCategories(_req, res));
routes.get('/expense-categories', _ra, (_req, res) => _catCtrl.listExpenseCategories(_req, res));
routes.use('/budgets', budgetRoutes);
routes.use('/events', eventsRoutes);
routes.use('/attendance', attendanceRoutes);
routes.use('/documents', documentsRoutes);
routes.use('/notifications', notificationsRoutes);
routes.use('/settings', settingsRoutes);
routes.use('/reports', reportsRoutes);
routes.use('/suggestions', suggestionsRoutes);
