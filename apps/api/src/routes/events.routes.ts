import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { EventsController } from '../controllers/events.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  calendarEventsSchema,
  bulkDeleteEventsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsSchema,
  updateEventSchema,
} from '../schemas/events.schemas.js';

const controller = new EventsController();
export const eventsRoutes = Router();

eventsRoutes.use(requireAuth);

eventsRoutes.get('/', validate(listEventsSchema), (req, res) => controller.list(req, res));
eventsRoutes.get('/calendar', validate(calendarEventsSchema), (req, res) => controller.calendar(req, res));

eventsRoutes.delete(
  '/bulk',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(bulkDeleteEventsSchema),
  (req, res) => controller.bulkRemove(req, res),
);

eventsRoutes.get('/:id', validate(eventIdParamSchema), (req, res) => controller.get(req, res));

eventsRoutes.post(
  '/',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER),
  validate(createEventSchema),
  (req, res) => controller.create(req, res),
);

eventsRoutes.put(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER),
  validate(updateEventSchema),
  (req, res) => controller.update(req, res),
);

eventsRoutes.delete(
  '/:id',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT),
  validate(eventIdParamSchema),
  (req, res) => controller.delete(req, res),
);
