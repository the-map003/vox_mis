import { prisma } from '../config/database.js';

export class DepartmentsService {
  async list(filters?: { isActive?: boolean }) {
    const where = filters?.isActive !== undefined ? { isActive: filters.isActive } : {};

    return prisma.department.findMany({
      where,
      include: {
        _count: { select: { members: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getById(id: string) {
    return prisma.department.findUnique({
      where: { id },
      include: {
        members: {
          select: {
            id: true,
            memberNumber: true,
            firstName: true,
            lastName: true,
            voicePart: true,
            status: true,
            phone: true,
            email: true,
          },
          orderBy: { firstName: 'asc' },
        },
        _count: { select: { members: true } },
      },
    });
  }

  async create(data: { name: string; description?: string; leaderId?: string }) {
    const createData: { name: string; description?: string | null; leaderId?: string | null } = {
      name: data.name,
    };
    if (data.description !== undefined) createData.description = data.description;
    if (data.leaderId !== undefined) createData.leaderId = data.leaderId;

    return prisma.department.create({
      data: createData,
      include: { _count: { select: { members: true } } },
    });
  }

  async update(id: string, data: { name?: string; description?: string | null; leaderId?: string | null; isActive?: boolean }) {
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) return null;

    return prisma.department.update({
      where: { id },
      data,
      include: { _count: { select: { members: true } } },
    });
  }

  async delete(id: string) {
    const activeMembers = await prisma.member.count({
      where: { departmentId: id, status: 'ACTIVE' },
    });

    if (activeMembers > 0) {
      throw new DepartmentHasActiveMembersError(activeMembers);
    }

    return prisma.department.delete({ where: { id } });
  }
}

export class DepartmentHasActiveMembersError extends Error {
  public readonly activeCount: number;

  constructor(activeCount: number) {
    super(`Cannot delete department with ${activeCount} active member(s)`);
    this.name = 'DepartmentHasActiveMembersError';
    this.activeCount = activeCount;
  }
}
