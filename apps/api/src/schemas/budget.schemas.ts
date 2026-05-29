import { z } from 'zod';

export const listBudgetsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      status: z.enum(['DRAFT', 'APPROVED', 'ACTIVE', 'CLOSED']).optional(),
      fiscalYear: z.string().optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const createBudgetSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    name: z.string().min(1),
    fiscalYear: z.number().int().min(2000).max(2100),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    totalAmount: z.number().positive(),
    notes: z.string().optional(),
  }),
});

export const updateBudgetSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(1).optional(),
    fiscalYear: z.number().int().min(2000).max(2100).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    totalAmount: z.number().positive().optional(),
    notes: z.string().optional(),
  }),
});

export const budgetIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const budgetStatusSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    status: z.enum(['DRAFT', 'APPROVED', 'ACTIVE', 'CLOSED']),
  }),
});

export const createBudgetLineSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    expenseCategoryId: z.string().min(1),
    description: z.string().optional(),
    allocatedAmount: z.number().positive(),
  }),
});

export const updateBudgetLineSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({
    id: z.string().min(1),
    lineId: z.string().min(1),
  }),
  body: z.object({
    expenseCategoryId: z.string().min(1).optional(),
    description: z.string().optional(),
    allocatedAmount: z.number().positive().optional(),
  }),
});

export const budgetLineParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({
    id: z.string().min(1),
    lineId: z.string().min(1),
  }),
});
