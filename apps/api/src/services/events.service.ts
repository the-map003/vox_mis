import { prisma } from '../config/database.js';

export type EventListFilters = {
  page: number;
  pageSize: number;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
  upcoming?: boolean;
};

export class EventsService {
  async list(filters: EventListFilters) {
    const where: Record<string, unknown> = {};

    if (filters.type) {
      where.type = filters.type;
    }
    if (filters.dateFrom) {
      where.eventDate = { ...(where.eventDate as object || {}), gte: new Date(filters.dateFrom) };
    }
    if (filters.dateTo) {
      where.eventDate = { ...(where.eventDate as object || {}), lte: new Date(filters.dateTo) };
    }
    if (filters.upcoming) {
      where.eventDate = { ...(where.eventDate as object || {}), gte: new Date() };
    }

    const [items, totalItems] = await prisma.$transaction([
      prisma.event.findMany({
        where,
        include: { _count: { select: { attendances: true } } },
        orderBy: { eventDate: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.event.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async calendar(year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const events = await prisma.event.findMany({
      where: {
        eventDate: { gte: startDate, lte: endDate },
      },
      orderBy: { eventDate: 'asc' },
    });

    const grouped: Record<string, typeof events> = {};
    for (const event of events) {
      const dateKey = event.eventDate.toISOString().slice(0, 10);
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(event);
    }

    return { year, month, events: grouped };
  }

  async getById(id: string) {
    const [event, activeMemberCount] = await Promise.all([
      prisma.event.findUnique({
        where: { id },
        include: {
          attendances: {
            select: {
              present: true,
              checkedAt: true,
              willAttend: true,
            },
          },
        },
      }),
      prisma.member.count({ where: { status: 'ACTIVE' } }),
    ]);
    if (!event) return null;

    const official = event.attendances.filter((a) => a.checkedAt != null);
    const present = official.filter((a) => a.present).length;
    const absent = official.filter((a) => !a.present).length;
    const officialCount = official.length;
    const rate = officialCount === 0 ? 0 : Math.round((present / officialCount) * 100);

    const declared = event.attendances.filter((a) => a.willAttend !== null);
    const available = event.attendances.filter((a) => a.willAttend === true).length;
    const unavailable = event.attendances.filter((a) => a.willAttend === false).length;
    const noResponse = Math.max(0, activeMemberCount - declared.length);

    const { attendances: _, ...eventData } = event;
    return {
      ...eventData,
      attendanceSummary: {
        total: activeMemberCount,
        present,
        absent,
        pending: Math.max(0, activeMemberCount - officialCount),
        rate,
        officialCount,
      },
      availabilitySummary: {
        totalMembers: activeMemberCount,
        available,
        unavailable,
        noResponse,
      },
    };
  }

  async create(data: Record<string, unknown>, createdById: string) {
    const createData: Record<string, unknown> = {
      title: data.title as string,
      type: data.type,
      eventDate: new Date(data.eventDate as string),
      isRecurring: (data.isRecurring as boolean) ?? false,
      createdById,
    };
    if (data.description) createData.description = data.description;
    if (data.endDate) createData.endDate = new Date(data.endDate as string);
    if (data.location) createData.location = data.location;
    if (data.recurringPattern) createData.recurringPattern = data.recurringPattern;

    return prisma.event.create({ data: createData as never });
  }

  async update(id: string, data: Record<string, unknown>) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) return null;

    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.eventDate !== undefined) updateData.eventDate = new Date(data.eventDate as string);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate as string);
    if (data.location !== undefined) updateData.location = data.location;
    if (data.isRecurring !== undefined) updateData.isRecurring = data.isRecurring;
    if (data.recurringPattern !== undefined) updateData.recurringPattern = data.recurringPattern;

    return prisma.event.update({ where: { id }, data: updateData as never });
  }

  async delete(id: string) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) return null;

    await prisma.$transaction([
      prisma.attendance.deleteMany({ where: { eventId: id } }),
      prisma.event.delete({ where: { id } }),
    ]);

    return existing;
  }

  async bulkDelete(ids: string[]) {
    return prisma.$transaction(async (tx) => {
      await tx.attendance.deleteMany({ where: { eventId: { in: ids } } });
      const result = await tx.event.deleteMany({ where: { id: { in: ids } } });
      return { count: result.count };
    });
  }
}
