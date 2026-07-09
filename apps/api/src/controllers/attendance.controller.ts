import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { AttendanceService } from '../services/attendance.service.js';
import { SystemRole } from '@vox/shared';
import type { AuthedRequest } from '../middleware/auth.middleware.js';
import { getLinkedMemberId } from '../utils/memberAccess.js';

const service = new AttendanceService();

export class AttendanceController {
  async getByEvent(req: Request, res: Response) {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    if (!eventId) return res.status(400).json({ success: false, data: null, message: 'Missing eventId' });
    const data = await service.getByEvent(eventId);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(data, 'Event attendance'));
  }

  async saveForEvent(req: Request, res: Response) {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    if (!eventId) return res.status(400).json({ success: false, data: null, message: 'Missing eventId' });
    const { records } = req.body as {
      records: { memberId: string; present: boolean; notes?: string }[];
    };
    const result = await service.saveForEvent(eventId, records);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(result, 'Attendance saved'));
  }

  async quickAddMember(req: Request, res: Response) {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    if (!eventId) return res.status(400).json({ success: false, data: null, message: 'Missing eventId' });
    const body = req.body as {
      firstName: string;
      lastName: string;
      voicePart?: string;
      phone?: string;
      present?: boolean;
    };
    const result = await service.quickAddMember(eventId, body);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.status(201).json(ok(result, 'Member added and attendance recorded'));
  }

  async qrScan(req: Request, res: Response) {
    const { qrToken, eventId } = req.body as { qrToken: string; eventId: string };
    const result = await service.qrScan(qrToken, eventId);
    if ('error' in result) {
      return res.status(400).json({ success: false, data: null, message: result.error });
    }
    return res.json(ok(result, 'QR scan recorded'));
  }

  async getByMember(req: AuthedRequest, res: Response) {
    const memberId = Array.isArray(req.params.memberId) ? req.params.memberId[0] : req.params.memberId;
    if (!memberId) return res.status(400).json({ success: false, data: null, message: 'Missing memberId' });
    const linkedId = await getLinkedMemberId(req.user.id);
    if (req.user.role === SystemRole.MEMBER && linkedId !== memberId) {
      return res.status(403).json({ success: false, data: null, message: 'Forbidden' });
    }
    const data = await service.getByMember(memberId);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(data, 'Member attendance'));
  }

  async getUpcomingAvailability(_req: Request, res: Response) {
    const data = await service.getUpcomingAvailability();
    return res.json(ok(data, 'Upcoming member availability'));
  }

  async getMyAvailability(req: AuthedRequest, res: Response) {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    if (!eventId) return res.status(400).json({ success: false, data: null, message: 'Missing eventId' });

    const memberId = await getLinkedMemberId(req.user.id);
    if (!memberId) {
      return res.status(400).json({ success: false, data: null, message: 'No member profile linked to this account' });
    }

    const data = await service.getMyAvailability(eventId, memberId);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(data, 'My availability'));
  }

  async declareAvailability(req: AuthedRequest, res: Response) {
    const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId;
    if (!eventId) return res.status(400).json({ success: false, data: null, message: 'Missing eventId' });

    const memberId = await getLinkedMemberId(req.user.id);
    if (!memberId) {
      return res.status(400).json({ success: false, data: null, message: 'No member profile linked to this account' });
    }

    const { available, reason } = req.body as { available: boolean; reason?: string };
    const result = await service.declareAvailability(eventId, memberId, { available, reason });
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    if ('error' in result && result.error === 'REASON_REQUIRED') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Please provide a reason when you are not available',
      });
    }
    return res.json(ok(result.attendance, 'Availability saved'));
  }

  async report(req: Request, res: Response) {
    const filters: { eventType?: string; dateFrom?: string; dateTo?: string } = {};
    if (typeof req.query.eventType === 'string') filters.eventType = req.query.eventType;
    if (typeof req.query.dateFrom === 'string') filters.dateFrom = req.query.dateFrom;
    if (typeof req.query.dateTo === 'string') filters.dateTo = req.query.dateTo;
    const data = await service.report(filters);
    return res.json(ok(data, 'Attendance report'));
  }
}
