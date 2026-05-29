import { prisma } from '../config/database.js';
import type { NotificationType, SystemRole } from '@prisma/client';

export type NotificationListFilters = {
  page: number;
  pageSize: number;
  unread?: boolean;
  type?: string;
};

export class NotificationsService {
  async list(userId: string, filters: NotificationListFilters) {
    const where: Record<string, unknown> = { userId };
    if (filters.unread !== undefined) where.isRead = !filters.unread;
    if (filters.type) where.type = filters.type;

    const [items, totalItems] = await prisma.$transaction([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.notification.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async markRead(id: string, userId: string) {
    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) return null;
    return prisma.notification.update({ where: { id }, data: { isRead: true } });
  }

  async markAllRead(userId: string) {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { updated: result.count };
  }

  async delete(id: string, userId: string) {
    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) return null;
    return prisma.notification.delete({ where: { id } });
  }

  async broadcast(title: string, message: string, targetRole?: SystemRole) {
    const where = targetRole ? { role: targetRole, isActive: true } : { isActive: true };
    const users = await prisma.user.findMany({ where, select: { id: true } });

    const data = users.map((u) => ({
      userId: u.id,
      type: 'ANNOUNCEMENT' as NotificationType,
      title,
      message,
    }));

    if (data.length === 0) return { sent: 0 };

    const result = await prisma.notification.createMany({ data });
    return { sent: result.count };
  }

  async createForUser(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    link?: string,
  ) {
    return prisma.notification.create({
      data: { userId, type, title, message, link: link ?? null },
    });
  }
}
