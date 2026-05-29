import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { ContributionsController } from '../controllers/contributions.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listContributionsSchema,
  createContributionSchema,
  updateContributionSchema,
  contributionIdParamSchema,
  bulkStatusSchema,
  bulkDeleteContributionsSchema,
  generateDuesSchema,
} from '../schemas/contributions.schemas.js';
import type { AuthedRequest } from '../middleware/auth.middleware.js';
import { prisma } from '../config/database.js';

const controller = new ContributionsController();
export const contributionsRoutes = Router();

contributionsRoutes.use(requireAuth);

const PRIVILEGED_ROLES: string[] = [
  SystemRole.SUPER_ADMIN,
  SystemRole.CHOIR_PRESIDENT,
  SystemRole.TREASURER,
  SystemRole.SECRETARY,
];

contributionsRoutes.get(
  '/',
  validate(listContributionsSchema),
  async (req, res, next) => {
    const user = (req as AuthedRequest).user;
    if (!PRIVILEGED_ROLES.includes(user.role)) {
      const member = await prisma.member.findUnique({
        where: { userId: user.id },
        select: { id: true },
      });
      req.query.memberId = member?.id ?? '__none__';
    }
    next();
  },
  (req, res) => controller.list(req, res),
);

contributionsRoutes.get(
  '/summary',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER, SystemRole.SECRETARY),
  (req, res) => controller.summary(req, res),
);

contributionsRoutes.get(
  '/overdue',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  (req, res) => controller.overdue(req, res),
);

contributionsRoutes.get(
  '/next-receipt-number',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  (req, res) => controller.nextReceiptNumber(req, res),
);

contributionsRoutes.patch(
  '/bulk',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(bulkStatusSchema),
  (req, res) => controller.bulkUpdateStatus(req, res),
);

contributionsRoutes.delete(
  '/bulk',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(bulkDeleteContributionsSchema),
  (req, res) => controller.bulkRemove(req, res),
);

contributionsRoutes.get(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER, SystemRole.SECRETARY),
  validate(contributionIdParamSchema),
  (req, res) => controller.get(req, res),
);

contributionsRoutes.post(
  '/',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(createContributionSchema),
  (req, res) => controller.create(req, res),
);

contributionsRoutes.put(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(updateContributionSchema),
  (req, res) => controller.update(req, res),
);

contributionsRoutes.delete(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(contributionIdParamSchema),
  (req, res) => controller.remove(req, res),
);

contributionsRoutes.post(
  '/generate-dues',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.TREASURER),
  validate(generateDuesSchema),
  (req, res) => controller.generateDues(req, res),
);
