import { Router } from 'express';
import { SystemRole } from '@vox/shared';
import { AttendanceController } from '../controllers/attendance.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  attendanceReportSchema,
  eventAttendanceSchema,
  memberAttendanceSchema,
  qrScanSchema,
  saveAttendanceSchema,
} from '../schemas/attendance.schemas.js';

const controller = new AttendanceController();
export const attendanceRoutes = Router();

attendanceRoutes.use(requireAuth);

attendanceRoutes.get(
  '/event/:eventId',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER),
  validate(eventAttendanceSchema),
  (req, res) => controller.getByEvent(req, res),
);

attendanceRoutes.post(
  '/event/:eventId',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER),
  validate(saveAttendanceSchema),
  (req, res) => controller.saveForEvent(req, res),
);

attendanceRoutes.post(
  '/qr-scan',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER, SystemRole.DEPARTMENT_LEADER),
  validate(qrScanSchema),
  (req, res) => controller.qrScan(req, res),
);

attendanceRoutes.get(
  '/member/:memberId',
  validate(memberAttendanceSchema),
  (req, res) => controller.getByMember(req, res),
);

attendanceRoutes.get(
  '/reports',
  requireRole(SystemRole.SUPER_ADMIN, SystemRole.CHOIR_PRESIDENT, SystemRole.SECRETARY, SystemRole.CHOIR_TRAINER),
  validate(attendanceReportSchema),
  (req, res) => controller.report(req, res),
);
