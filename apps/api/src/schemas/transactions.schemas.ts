import { z } from 'zod';

export const listTransactionsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      type: z.enum(['INCOME', 'EXPENSE']).optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
      incomeCategoryId: z.string().optional(),
      expenseCategoryId: z.string().optional(),
      budgetLineId: z.string().optional(),
      isApproved: z.enum(['true', 'false']).optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const createTransactionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    type: z.enum(['INCOME', 'EXPENSE']),
    amount: z.number().positive(),
    description: z.string().min(1),
    date: z.string().datetime(),
    reference: z.string().optional(),
    incomeCategoryId: z.string().optional(),
    expenseCategoryId: z.string().optional(),
    budgetLineId: z.string().optional(),
  }),
});

export const updateTransactionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    type: z.enum(['INCOME', 'EXPENSE']).optional(),
    amount: z.number().positive().optional(),
    description: z.string().min(1).optional(),
    date: z.string().datetime().optional(),
    reference: z.string().optional(),
    incomeCategoryId: z.string().nullable().optional(),
    expenseCategoryId: z.string().nullable().optional(),
    budgetLineId: z.string().nullable().optional(),
  }),
});

export const transactionIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const approveTransactionSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const rejectTransactionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    rejectionReason: z.string().min(1),
  }),
});

export const bulkDeleteTransactionsSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
  }),
});

export const bulkDeleteCategoriesSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
  }),
});

export const transactionSummarySchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
    })
    .passthrough(),
});

export const categoryIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const createIncomeCategorySchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
  }),
});

export const updateIncomeCategorySchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const createExpenseCategorySchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    name: z.string().min(1),
    description: z.string().optional(),
  }),
});

export const updateExpenseCategorySchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});
