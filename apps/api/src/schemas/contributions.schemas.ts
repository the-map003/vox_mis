import { z } from 'zod';

export const listContributionsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      memberId: z.string().optional(),
      contributionTypeId: z.string().optional(),
      status: z.enum(['PAID', 'PENDING', 'OVERDUE', 'WAIVED']).optional(),
      periodMonth: z.string().regex(/^\d{1,2}$/).optional(),
      periodYear: z.string().regex(/^\d{4}$/).optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const createContributionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    memberId: z.string().min(1),
    contributionTypeId: z.string().min(1),
    amount: z.number().positive(),
    dueDate: z.string().datetime(),
    paidDate: z.string().datetime().optional(),
    status: z.enum(['PAID', 'PENDING', 'OVERDUE', 'WAIVED']).optional(),
    paymentMethod: z.string().optional(),
    receiptNumber: z.string().optional(),
    notes: z.string().optional(),
    periodMonth: z.number().int().min(1).max(12).optional(),
    periodYear: z.number().int().min(2000).max(2100).optional(),
  }),
});

export const updateContributionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    memberId: z.string().min(1).optional(),
    contributionTypeId: z.string().min(1).optional(),
    amount: z.number().positive().optional(),
    dueDate: z.string().datetime().optional(),
    paidDate: z.string().datetime().nullable().optional(),
    status: z.enum(['PAID', 'PENDING', 'OVERDUE', 'WAIVED']).optional(),
    paymentMethod: z.string().nullable().optional(),
    receiptNumber: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    periodMonth: z.number().int().min(1).max(12).nullable().optional(),
    periodYear: z.number().int().min(2000).max(2100).nullable().optional(),
  }),
});

export const contributionIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const bulkDeleteContributionsSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
  }),
});

export const bulkStatusSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
    status: z.enum(['PAID', 'PENDING', 'OVERDUE', 'WAIVED']),
  }),
});

export const generateDuesSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2000).max(2100),
    contributionTypeId: z.string().min(1),
  }),
});
