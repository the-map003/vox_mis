import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { MembersController } from '../controllers/members.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  handleMemberPhotoUploadError,
  memberPhotoUpload,
} from '../middleware/memberPhotoUpload.middleware.js';
import {
  bulkDeleteMembersSchema,
  createMemberSchema,
  listMembersSchema,
  memberIdParamSchema,
  memberStatusSchema,
  updateMemberSchema,
} from '../schemas/members.schemas.js';

const controller = new MembersController();
export const membersRoutes = Router();

const memberManageRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.CHOIR_PRESIDENT,
  SystemRole.SECRETARY,
] as const;

membersRoutes.use(requireAuth);

membersRoutes.get('/', requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.TREASURER, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER), validate(listMembersSchema), (req, res) =>
  controller.list(req, res),
);
membersRoutes.get(
  '/stats',
  requireRole(
    SystemRole.SUPER_ADMIN,
    SystemRole.CHOIR_PRESIDENT,
    SystemRole.SECRETARY,
    SystemRole.TREASURER,
    SystemRole.CHOIR_TRAINER,
    SystemRole.DEPARTMENT_LEADER,
  ),
  (req, res) => controller.stats(req, res),
);

membersRoutes.post(
  '/',
  requireRole(...memberManageRoles),
  validate(createMemberSchema),
  (req, res) => controller.create(req, res),
);

membersRoutes.delete(
  '/bulk',
  requireRole(...memberManageRoles),
  validate(bulkDeleteMembersSchema),
  (req, res) => controller.bulkRemove(req, res),
);

membersRoutes.delete(
  '/bulk/permanent',
  requireRole(SystemRole.SUPER_ADMIN),
  validate(bulkDeleteMembersSchema),
  (req, res) => controller.bulkPermanentRemove(req, res),
);

membersRoutes.get('/:id', validate(memberIdParamSchema), (req, res) => controller.get(req as never, res));
membersRoutes.post(
  '/:id/photo',
  requireRole(...memberManageRoles),
  validate(memberIdParamSchema),
  memberPhotoUpload.single('photo'),
  handleMemberPhotoUploadError,
  (req, res) => controller.uploadPhoto(req, res),
);

membersRoutes.delete(
  '/:id/photo',
  requireRole(...memberManageRoles),
  validate(memberIdParamSchema),
  (req, res) => controller.deletePhoto(req, res),
);

membersRoutes.put(
  '/:id',
  requireRole(...memberManageRoles),
  validate(updateMemberSchema),
  (req, res) => controller.update(req, res),
);
membersRoutes.patch(
  '/:id/status',
  requireRole(...memberManageRoles),
  validate(memberStatusSchema),
  (req, res) => controller.setStatus(req, res),
);
membersRoutes.delete(
  '/:id',
  requireRole(...memberManageRoles),
  validate(memberIdParamSchema),
  (req, res) => controller.remove(req, res),
);

membersRoutes.delete(
  '/:id/permanent',
  requireRole(SystemRole.SUPER_ADMIN),
  validate(memberIdParamSchema),
  (req, res) => controller.permanentRemove(req, res),
);

membersRoutes.get('/:id/contributions', validate(memberIdParamSchema), (req, res) => controller.contributions(req as never, res));
membersRoutes.get('/:id/attendance', validate(memberIdParamSchema), (req, res) => controller.attendance(req as never, res));
membersRoutes.get('/:id/qr', requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY), validate(memberIdParamSchema), (req, res) =>
  controller.regenerateQr(req, res),
);

