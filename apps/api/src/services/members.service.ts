import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { prisma } from '../config/database.js';
import { generateMemberNumber } from '../utils/memberNumber.js';
import {
  deleteMemberPhotoByUrl,
  deleteMemberPhotoFiles,
  extensionFromMime,
  memberPhotoPublicUrl,
} from '../utils/memberPhotoStorage.js';
import type { SystemRole } from '@vox/shared';

export type MemberListFilters = {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
  voicePart?: string;
  departmentId?: string;
  year?: number;
};

const MEMBER_PATCH_KEYS = new Set([
  'firstName',
  'lastName',
  'middleName',
  'gender',
  'dateOfBirth',
  'phone',
  'whatsappNumber',
  'alternatePhone',
  'email',
  'address',
  'city',
  'country',
  'occupation',
  'skills',
  'voicePart',
  'departmentId',
  'joinDate',
  'status',
  'isBaptized',
  'isConfirmed',
  'emergencyContactName',
  'emergencyContactPhone',
  'notes',
]);

function pickMemberPatch(raw: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const key of MEMBER_PATCH_KEYS) {
    if (key in raw) data[key] = raw[key];
  }
  return data;
}

export class MembersService {
  async list(filters: MemberListFilters) {
    const where = {
      ...(filters.q
        ? {
            OR: [
              { firstName: { contains: filters.q, mode: 'insensitive' as const } },
              { lastName: { contains: filters.q, mode: 'insensitive' as const } },
              { memberNumber: { contains: filters.q, mode: 'insensitive' as const } },
              { phone: { contains: filters.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(filters.status ? { status: filters.status as never } : {}),
      ...(filters.voicePart ? { voicePart: filters.voicePart as never } : {}),
      ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
      ...(filters.year ? { joinDate: { gte: new Date(filters.year, 0, 1), lt: new Date(filters.year + 1, 0, 1) } } : {}),
    };

    const [items, totalItems] = await prisma.$transaction([
      prisma.member.findMany({
        where,
        include: { department: true },
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.member.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async stats() {
    const byStatus = await prisma.member.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    const byVoice = await prisma.member.groupBy({
      by: ['voicePart'],
      _count: { _all: true },
    });
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    const newThisMonth = await prisma.member.count({ where: { createdAt: { gte: start } } });
    return { byStatus, byVoice, newThisMonth };
  }

  async getById(id: string) {
    const member = await prisma.member.findUnique({
      where: { id },
      include: { department: true, user: { select: { id: true, email: true, role: true, isActive: true } } },
    });
    if (!member) return null;

    const contributionsPaid = await prisma.contribution.aggregate({
      where: { memberId: id, status: 'PAID' },
      _sum: { amount: true },
    });

    const attendanceCounts = await prisma.attendance.aggregate({
      where: { memberId: id },
      _count: { _all: true },
    });
    const presentCounts = await prisma.attendance.aggregate({
      where: { memberId: id, present: true },
      _count: { _all: true },
    });
    const attendanceRate =
      attendanceCounts._count._all === 0
        ? 0
        : Math.round((presentCounts._count._all / attendanceCounts._count._all) * 100);

    return {
      member,
      summary: {
        contributionsPaidTotal: contributionsPaid._sum.amount,
        attendanceRate,
      },
    };
  }

  async create(input: {
    member: Record<string, unknown>;
    accountEmail: string;
    role: SystemRole;
    tempPassword: string;
  }) {
    const passwordHash = await bcrypt.hash(input.tempPassword, 12);
    const memberNumber = await generateMemberNumber();

    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.accountEmail,
          passwordHash,
          role: input.role as never,
          isActive: true,
          isEmailVerified: false,
        },
      });

      const qrToken = `voxamoris:${user.id}`;
      const qrCodeUrl = await QRCode.toDataURL(qrToken, { margin: 1, width: 256 });

      const data = Object.assign({}, input.member, {
        userId: user.id,
        memberNumber,
        qrCodeUrl,
      }) as Record<string, unknown>;

      const member = await tx.member.create({
        data: data as never,
      });

      return { user, member };
    });
  }

  async quickCreate(input: {
    firstName: string;
    lastName: string;
    voicePart?: string | null;
    phone?: string | null;
  }) {
    const memberNumber = await generateMemberNumber();
    const tempPassword = crypto.randomBytes(12).toString('hex');
    const accountEmail = `quick-${memberNumber.toLowerCase()}@pending.voxamoris.local`;

    const member: Record<string, unknown> = {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      status: 'ACTIVE',
      notes: 'Quick-added during attendance. Complete profile pending.',
    };
    if (input.voicePart) member.voicePart = input.voicePart;
    if (input.phone?.trim()) member.phone = input.phone.trim();

    return this.create({
      member,
      accountEmail,
      role: 'MEMBER' as SystemRole,
      tempPassword,
    });
  }

  async update(id: string, input: { member: Record<string, unknown>; account?: { email?: string; role?: SystemRole; tempPassword?: string } }) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.member.findUnique({ where: { id } });
      if (!existing) return null;

      const member = await tx.member.update({
        where: { id },
        data: pickMemberPatch(input.member) as never,
      });

      if (input.account) {
        const data: Record<string, unknown> = {};
        if (input.account.email) data.email = input.account.email;
        if (input.account.role) data.role = input.account.role as never;
        if (input.account.tempPassword) data.passwordHash = await bcrypt.hash(input.account.tempPassword, 12);
        if (Object.keys(data).length > 0) {
          await tx.user.update({ where: { id: member.userId }, data: data as never });
        }
      }

      return member;
    });
  }

  async setStatus(id: string, status: string) {
    return prisma.member.update({ where: { id }, data: { status: status as never } });
  }

  async setPhoto(id: string, mimetype: string) {
    const existing = await prisma.member.findUnique({ where: { id }, select: { id: true, photoUrl: true } });
    if (!existing) return null;

    await deleteMemberPhotoByUrl(existing.photoUrl);
    const ext = extensionFromMime(mimetype);
    const photoUrl = memberPhotoPublicUrl(id, ext);

    return prisma.member.update({
      where: { id },
      data: { photoUrl, photoPublicId: null },
    });
  }

  async removePhoto(id: string) {
    const existing = await prisma.member.findUnique({ where: { id }, select: { id: true, photoUrl: true } });
    if (!existing) return null;
    await deleteMemberPhotoByUrl(existing.photoUrl);
    return prisma.member.update({
      where: { id },
      data: { photoUrl: null, photoPublicId: null },
    });
  }

  async softDelete(id: string) {
    const existing = await prisma.member.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return null;
    return prisma.member.update({ where: { id }, data: { status: 'ALUMNI' } });
  }

  async bulkSoftDelete(ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    const result = await prisma.member.updateMany({
      where: { id: { in: uniqueIds } },
      data: { status: 'ALUMNI' },
    });
    return { count: result.count, requested: uniqueIds.length };
  }

  /** Removes member, login account, contributions, and attendance — cannot be undone. */
  async hardDelete(id: string) {
    return prisma.$transaction(async (tx) => {
      const member = await tx.member.findUnique({ where: { id }, select: { id: true, userId: true } });
      if (!member) return null;

      await deleteMemberPhotoFiles(id);

      await tx.contribution.deleteMany({ where: { memberId: id } });
      await tx.attendance.deleteMany({ where: { memberId: id } });
      await tx.auditLog.deleteMany({ where: { userId: member.userId } });
      await tx.notification.deleteMany({ where: { userId: member.userId } });
      await tx.member.delete({ where: { id } });
      await tx.user.delete({ where: { id: member.userId } });

      return { id: member.id };
    });
  }

  async bulkHardDelete(ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    let count = 0;
    for (const id of uniqueIds) {
      const deleted = await this.hardDelete(id);
      if (deleted) count += 1;
    }
    return { count, requested: uniqueIds.length };
  }

  async contributions(memberId: string) {
    return prisma.contribution.findMany({
      where: { memberId },
      include: { contributionType: true },
      orderBy: { dueDate: 'desc' },
    });
  }

  async attendance(memberId: string) {
    return prisma.attendance.findMany({
      where: { memberId },
      include: { event: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async regenerateQr(memberId: string) {
    const member = await prisma.member.findUnique({ where: { id: memberId } });
    if (!member) return null;
    const qrToken = `voxamoris:${member.userId}`;
    const qrCodeUrl = await QRCode.toDataURL(qrToken, { margin: 1, width: 256 });
    return prisma.member.update({ where: { id: memberId }, data: { qrCodeUrl } });
  }
}

