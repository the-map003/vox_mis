import { z } from 'zod';

export const listDocumentsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      category: z.enum(['FINANCIAL', 'MUSICAL', 'ADMINISTRATIVE', 'EVENT', 'MEMBER', 'OTHER']).optional(),
      search: z.string().optional(),
      tags: z.string().optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const createDocumentSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    category: z.enum(['FINANCIAL', 'MUSICAL', 'ADMINISTRATIVE', 'EVENT', 'MEMBER', 'OTHER']),
    fileUrl: z.string().min(1),
    fileName: z.string().min(1),
    fileSize: z.number().int().nonnegative(),
    mimeType: z.string().min(1),
    isPublic: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    visibleToRoles: z.array(z.string()).optional(),
  }),
});

export const updateDocumentSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: createDocumentSchema.shape.body.partial(),
});

export const documentIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});
