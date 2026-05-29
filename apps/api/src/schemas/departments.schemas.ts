import { z } from 'zod';

export const listDepartmentsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      isActive: z.enum(['true', 'false']).optional(),
    })
    .passthrough(),
});

export const createDepartmentSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    leaderId: z.string().optional(),
  }),
});

export const updateDepartmentSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().nullable().optional(),
    leaderId: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const departmentIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});
