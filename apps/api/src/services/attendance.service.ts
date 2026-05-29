import { prisma } from '../config/database.js';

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
      select: { memberId: true, present: true, checkedAt: true, notes: true },
    });

    const recordMap = new Map(records.map((r) => [r.memberId, r]));

    const sheet = members.map((member) => {
      const record = recordMap.get(member.id);
      return {
        ...member,
        present: record?.present ?? null,
        checkedAt: record?.checkedAt ?? null,
        notes: record?.notes ?? null,
      };
    });

    return { event, sheet };
  }

  async saveForEvent(eventId: string, records: { memberId: string; present: boolean }[]) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) return null;

    return prisma.$transaction(
      records.map((record) =>
        prisma.attendance.upsert({
          where: { memberId_eventId: { memberId: record.memberId, eventId } },
          create: {
            memberId: record.memberId,
            eventId,
            present: record.present,
            checkedAt: record.present ? new Date() : null,
          },
          update: {
            present: record.present,
            checkedAt: record.present ? new Date() : null,
          },
        }),
      ),
    );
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
