import { prisma } from '../config/database.js';
import {
  canDeleteDocument,
  canViewDocument,
  isDocumentLeader,
  type Viewer,
} from '../utils/documentPermissions.js';
import { deleteDocumentFileByUrl, documentPublicUrl } from '../utils/documentStorage.js';

export type DocumentListFilters = {
  page: number;
  pageSize: number;
  category?: string;
  search?: string;
  tags?: string[];
};

const uploadedBySelect = {
  id: true,
  email: true,
  role: true,
  member: { select: { firstName: true, lastName: true } },
} as const;

function buildListWhere(filters: DocumentListFilters, viewer: Viewer) {
  const and: Record<string, unknown>[] = [];

  if (filters.category) and.push({ category: filters.category });
  if (filters.search) {
    and.push({
      OR: [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { fileName: { contains: filters.search, mode: 'insensitive' } },
      ],
    });
  }
  if (filters.tags && filters.tags.length > 0) {
    and.push({ tags: { hasSome: filters.tags } });
  }

  if (!isDocumentLeader(viewer.role)) {
    const role = viewer.role.trim().toUpperCase().replace(/\s+/g, '_');
    and.push({
      OR: [
        { uploadedById: viewer.id },
        { visibleToRoles: { isEmpty: true } },
        { visibleToRoles: { has: role } },
      ],
    });
  }

  return and.length > 0 ? { AND: and } : {};
}

export class DocumentsService {
  async list(filters: DocumentListFilters, viewer: Viewer) {
    const where = buildListWhere(filters, viewer);

    const [items, totalItems] = await prisma.$transaction([
      prisma.document.findMany({
        where,
        include: { uploadedBy: { select: uploadedBySelect } },
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.document.count({ where }),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items: items.map((doc) => ({
        ...doc,
        canDelete: canDeleteDocument(doc, viewer),
      })),
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async getById(id: string, viewer: Viewer) {
    const doc = await prisma.document.findUnique({
      where: { id },
      include: { uploadedBy: { select: uploadedBySelect } },
    });
    if (!doc) return null;
    if (!canViewDocument(doc, viewer)) return 'forbidden' as const;
    return { ...doc, canDelete: canDeleteDocument(doc, viewer) };
  }

  async create(data: Record<string, unknown>, uploadedById: string) {
    const visibleToRoles = (data.visibleToRoles as string[]) ?? [];
    const createData: Record<string, unknown> = {
      title: data.title as string,
      category: data.category,
      fileUrl: data.fileUrl as string,
      fileName: data.fileName as string,
      fileSize: data.fileSize as number,
      mimeType: data.mimeType as string,
      isPublic: (data.isPublic as boolean) ?? false,
      visibleToRoles,
      tags: (data.tags as string[]) ?? [],
      uploadedById,
    };
    if (data.description) createData.description = data.description;

    const created = await prisma.document.create({
      data: createData as never,
      include: { uploadedBy: { select: uploadedBySelect } },
    });
    return created;
  }

  createFromUploadedFile(
    file: Express.Multer.File,
    fields: {
      title: string;
      description?: string;
      category: string;
      tags?: string[];
      visibleToRoles?: string[];
    },
    uploadedById: string,
  ) {
    return this.create(
      {
        title: fields.title,
        description: fields.description,
        category: fields.category,
        fileUrl: documentPublicUrl(file.filename),
        fileName: file.originalname || file.filename,
        fileSize: file.size,
        mimeType: file.mimetype,
        tags: fields.tags ?? [],
        visibleToRoles: fields.visibleToRoles ?? [],
      },
      uploadedById,
    );
  }

  async update(id: string, data: Record<string, unknown>, viewer: Viewer) {
    const existing = await prisma.document.findUnique({ where: { id } });
    if (!existing) return null;
    if (!canViewDocument(existing, viewer)) return 'forbidden' as const;
    const isOwner = existing.uploadedById === viewer.id;
    if (!isDocumentLeader(viewer.role) && !isOwner) return 'forbidden' as const;

    const updateData: Record<string, unknown> = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.isPublic !== undefined) updateData.isPublic = data.isPublic;
    if (data.tags !== undefined) updateData.tags = data.tags;
    if (data.visibleToRoles !== undefined) updateData.visibleToRoles = data.visibleToRoles;
    if (isDocumentLeader(viewer.role)) {
      if (data.fileUrl !== undefined) updateData.fileUrl = data.fileUrl;
      if (data.fileName !== undefined) updateData.fileName = data.fileName;
      if (data.fileSize !== undefined) updateData.fileSize = data.fileSize;
      if (data.mimeType !== undefined) updateData.mimeType = data.mimeType;
    }

    return prisma.document.update({
      where: { id },
      data: updateData as never,
      include: { uploadedBy: { select: uploadedBySelect } },
    });
  }

  async delete(id: string, viewer: Viewer) {
    const existing = await prisma.document.findUnique({ where: { id } });
    if (!existing) return null;
    if (!canDeleteDocument(existing, viewer)) return 'forbidden' as const;
    await deleteDocumentFileByUrl(existing.fileUrl);
    await prisma.document.delete({ where: { id } });
    return existing;
  }
}
