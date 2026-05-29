import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { AttendanceService } from '../services/attendance.service.js';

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
    const { records } = req.body as { records: { memberId: string; present: boolean }[] };
    const result = await service.saveForEvent(eventId, records);
    if (!result) return res.status(404).json({ success: false, data: null, message: 'Event not found' });
    return res.json(ok(result, 'Attendance saved'));
  }

  async qrScan(req: Request, res: Response) {
    const { qrToken, eventId } = req.body as { qrToken: string; eventId: string };
    const result = await service.qrScan(qrToken, eventId);
    if ('error' in result) {
      return res.status(400).json({ success: false, data: null, message: result.error });
    }
    return res.json(ok(result, 'QR scan recorded'));
  }

  async getByMember(req: Request, res: Response) {
    const memberId = Array.isArray(req.params.memberId) ? req.params.memberId[0] : req.params.memberId;
    if (!memberId) return res.status(400).json({ success: false, data: null, message: 'Missing memberId' });
    const data = await service.getByMember(memberId);
    if (!data) return res.status(404).json({ success: false, data: null, message: 'Member not found' });
    return res.json(ok(data, 'Member attendance'));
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
