import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { NotificationsController } from '../controllers/notifications.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  listNotificationsSchema,
  notificationIdParamSchema,
  broadcastSchema,
} from '../schemas/notifications.schemas.js';

const controller = new NotificationsController();
export const notificationsRoutes = Router();

notificationsRoutes.use(requireAuth);

notificationsRoutes.get('/', validate(listNotificationsSchema), (req, res) =>
  controller.list(req as never, res),
);

notificationsRoutes.patch('/:id/read', validate(notificationIdParamSchema), (req, res) =>
  controller.markRead(req as never, res),
);

notificationsRoutes.patch('/read-all', (req, res) => controller.markAllRead(req as never, res));

notificationsRoutes.delete('/:id', validate(notificationIdParamSchema), (req, res) =>
  controller.delete(req as never, res),
);

notificationsRoutes.post(
  '/broadcast',
  requireRole(
    SystemRole.SUPER_ADMIN,
    SystemRole.CHOIR_PRESIDENT,
    SystemRole.SECRETARY,
    SystemRole.CHOIR_TRAINER,
    SystemRole.DEPARTMENT_LEADER,
  ),
  validate(broadcastSchema),
  (req, res) => controller.broadcast(req as never, res),
);
