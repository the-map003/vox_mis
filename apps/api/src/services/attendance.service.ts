import { prisma } from '../config/database.js';
import { MembersService } from './members.service.js';

export class AttendanceService {
  async getByEvent(eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    const members = await prisma.member.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, firstName: true, lastName: true, memberNumber: true, voicePart: true },
      orderBy: { lastName: 'asc' },
    });

    const records = await prisma.attendance.findMany({
      where: { eventId },
      select: {
        memberId: true,
        present: true,
        checkedAt: true,
        notes: true,
        willAttend: true,
        availabilityNote: true,
        availabilityAt: true,
      },
    });

    const recordMap = new Map(records.map((r) => [r.memberId, r]));

    const sheet = members.map((member) => {
      const record = recordMap.get(member.id);
      return {
        ...member,
        // Official present/absent only after a leader records attendance (checkedAt set).
        present: record?.checkedAt != null ? record.present : null,
        checkedAt: record?.checkedAt ?? null,
        notes: record?.notes ?? null,
        willAttend: record?.willAttend ?? null,
        availabilityNote: record?.availabilityNote ?? null,
        availabilityAt: record?.availabilityAt ?? null,
      };
    });

    return { event, sheet };
  }

  async saveForEvent(
    eventId: string,
    records: { memberId: string; present: boolean; notes?: string }[],
  ) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    return prisma.$transaction(
      records.map((record) => {
        const notes = record.present ? null : (record.notes?.trim() || null);
        return prisma.attendance.upsert({
          where: { memberId_eventId: { memberId: record.memberId, eventId } },
          create: {
            memberId: record.memberId,
            eventId,
            present: record.present,
            checkedAt: new Date(),
            notes,
          },
          update: {
            present: record.present,
            checkedAt: new Date(),
            notes,
          },
        });
      }),
    );
  }

  async quickAddMember(
    eventId: string,
    input: {
      firstName: string;
      lastName: string;
      voicePart?: string | null;
      phone?: string | null;
      present?: boolean;
    },
  ) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    const membersService = new MembersService();
    const { member } = await membersService.quickCreate(input);
    const present = input.present ?? true;

    await prisma.attendance.upsert({
      where: { memberId_eventId: { memberId: member.id, eventId } },
      create: {
        memberId: member.id,
        eventId,
        present,
        checkedAt: new Date(),
      },
      update: {
        present,
        checkedAt: new Date(),
        ...(present ? { notes: null } : {}),
      },
    });

    return {
      member: {
        id: member.id,
        firstName: member.firstName,
        lastName: member.lastName,
        memberNumber: member.memberNumber,
        voicePart: member.voicePart,
      },
      present,
    };
  }

  async qrScan(qrToken: string, eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return { error: 'Event not found' };

    const match = qrToken.match(/^voxamoris:(.+)$/);
    if (!match || !match[1]) return { error: 'Invalid QR token' };
    const userId: string = match[1];

    const member = await prisma.member.findUnique({ where: { userId } });
    if (!member) return { error: 'Member not found' };

    const attendance = await prisma.attendance.upsert({
      where: { memberId_eventId: { memberId: member.id, eventId } },
      create: {
        memberId: member.id,
        eventId,
        present: true,
        checkedAt: new Date(),
      },
      update: {
        present: true,
        checkedAt: new Date(),
      },
    });

    return { attendance, member: { id: member.id, firstName: member.firstName, lastName: member.lastName, memberNumber: member.memberNumber } };
  }

  async getMyAvailability(eventId: string, memberId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    const record = await prisma.attendance.findUnique({
      where: { memberId_eventId: { memberId, eventId } },
      select: {
        willAttend: true,
        availabilityNote: true,
        availabilityAt: true,
        present: true,
      },
    });

    return {
      event: {
        id: event.id,
        title: event.title,
        type: event.type,
        eventDate: event.eventDate,
        location: event.location,
      },
      willAttend: record?.willAttend ?? null,
      availabilityNote: record?.availabilityNote ?? null,
      availabilityAt: record?.availabilityAt ?? null,
      present: record?.present ?? false,
    };
  }

  async declareAvailability(
    eventId: string,
    memberId: string,
    input: { available: boolean; reason?: string },
  ) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    const note = input.available ? null : (input.reason?.trim() || null);
    if (!input.available && !note) {
      return { error: 'REASON_REQUIRED' as const };
    }

    const attendance = await prisma.attendance.upsert({
      where: { memberId_eventId: { memberId, eventId } },
      create: {
        memberId,
        eventId,
        willAttend: input.available,
        availabilityNote: note,
        availabilityAt: new Date(),
      },
      update: {
        willAttend: input.available,
        availabilityNote: note,
        availabilityAt: new Date(),
      },
    });

    return { attendance };
  }

  async getUpcomingAvailability(limit = 8) {
    const now = new Date();

    const events = await prisma.event.findMany({
      where: { eventDate: { gte: now } },
      orderBy: { eventDate: 'asc' },
      take: limit,
      select: {
        id: true,
        title: true,
        type: true,
        eventDate: true,
        location: true,
      },
    });

    if (events.length === 0) return [];

    const activeMembers = await prisma.member.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        memberNumber: true,
        voicePart: true,
      },
      orderBy: { lastName: 'asc' },
    });

    const eventIds = events.map((e) => e.id);
    const records = await prisma.attendance.findMany({
      where: { eventId: { in: eventIds } },
      select: {
        eventId: true,
        memberId: true,
        willAttend: true,
        availabilityNote: true,
        availabilityAt: true,
      },
    });

    return events.map((event) => {
      const eventRecords = records.filter((r) => r.eventId === event.id);
      const available: Array<{
        id: string;
        firstName: string;
        lastName: string;
        memberNumber: string;
        voicePart: string | null;
        availabilityAt: Date | null;
      }> = [];
      const unavailable: Array<{
        id: string;
        firstName: string;
        lastName: string;
        memberNumber: string;
        voicePart: string | null;
        reason: string | null;
        availabilityAt: Date | null;
      }> = [];
      const undeclared: Array<{
        id: string;
        firstName: string;
        lastName: string;
        memberNumber: string;
        voicePart: string | null;
      }> = [];

      for (const member of activeMembers) {
        const rec = eventRecords.find((r) => r.memberId === member.id);
        if (!rec || rec.willAttend === null) {
          undeclared.push(member);
        } else if (rec.willAttend) {
          available.push({ ...member, availabilityAt: rec.availabilityAt });
        } else {
          unavailable.push({
            ...member,
            reason: rec.availabilityNote,
            availabilityAt: rec.availabilityAt,
          });
        }
      }

      return {
        event,
        summary: {
          total: activeMembers.length,
          available: available.length,
          unavailable: unavailable.length,
          undeclared: undeclared.length,
        },
        available,
        unavailable,
        undeclared,
      };
    });
  }

  async getByMember(memberId: string) {
    const member = await prisma.member.findUnique({ where: { id: memberId } });
    if (!member) return null;

    const records = await prisma.attendance.findMany({
      where: { memberId },
      include: { event: { select: { id: true, title: true, type: true, eventDate: true, location: true } } },
      orderBy: { event: { eventDate: 'desc' } },
    });

    const total = records.length;
    const present = records.filter((r) => r.present).length;
    const rate = total === 0 ? 0 : Math.round((present / total) * 100);

    return { member: { id: member.id, firstName: member.firstName, lastName: member.lastName }, records, summary: { total, present, absent: total - present, rate } };
  }

  async report(filters: { eventType?: string; dateFrom?: string; dateTo?: string }) {
    const eventWhere: Record<string, unknown> = {};
    if (filters.eventType) eventWhere.type = filters.eventType;
    if (filters.dateFrom || filters.dateTo) {
      eventWhere.eventDate = {};
      if (filters.dateFrom) (eventWhere.eventDate as Record<string, unknown>).gte = new Date(filters.dateFrom);
      if (filters.dateTo) (eventWhere.eventDate as Record<string, unknown>).lte = new Date(filters.dateTo);
    }

    const events = await prisma.event.findMany({
      where: eventWhere,
      select: { id: true, title: true, type: true, eventDate: true },
      orderBy: { eventDate: 'desc' },
    });

    const eventIds = events.map((e) => e.id);

    const attendances = await prisma.attendance.findMany({
      where: { eventId: { in: eventIds } },
      include: { member: { select: { id: true, firstName: true, lastName: true, voicePart: true } } },
    });

    // Per-event summary
    const perEvent = events.map((event) => {
      const eventRecords = attendances.filter((a) => a.eventId === event.id);
      const present = eventRecords.filter((a) => a.present).length;
      const total = eventRecords.length;
      return { ...event, total, present, absent: total - present, rate: total === 0 ? 0 : Math.round((present / total) * 100) };
    });

    // Per-member summary
    const memberMap = new Map<string, { id: string; firstName: string; lastName: string; voicePart: string | null; present: number; total: number }>();
    for (const a of attendances) {
      const key = a.member.id;
      if (!memberMap.has(key)) {
        memberMap.set(key, { id: a.member.id, firstName: a.member.firstName, lastName: a.member.lastName, voicePart: a.member.voicePart, present: 0, total: 0 });
      }
      const entry = memberMap.get(key)!;
      entry.total++;
      if (a.present) entry.present++;
    }
    const perMember = Array.from(memberMap.values()).map((m) => ({
      ...m,
      absent: m.total - m.present,
      rate: m.total === 0 ? 0 : Math.round((m.present / m.total) * 100),
    }));

    // Per voice-part summary
    const voiceMap = new Map<string, { present: number; total: number }>();
    for (const a of attendances) {
      const vp = a.member.voicePart ?? 'UNASSIGNED';
      if (!voiceMap.has(vp)) voiceMap.set(vp, { present: 0, total: 0 });
      const entry = voiceMap.get(vp)!;
      entry.total++;
      if (a.present) entry.present++;
    }
    const perVoicePart = Array.from(voiceMap.entries()).map(([voicePart, data]) => ({
      voicePart,
      ...data,
      absent: data.total - data.present,
      rate: data.total === 0 ? 0 : Math.round((data.present / data.total) * 100),
    }));

    return { perEvent, perMember, perVoicePart, totalEvents: events.length };
  }
}
