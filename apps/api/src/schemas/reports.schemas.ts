import { z } from 'zod';

export const financialSummarySchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      startDate: z.string().min(1),
      endDate: z.string().min(1),
    })
    .passthrough(),
});

export const contributionsReportSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      startDate: z.string().min(1),
      endDate: z.string().min(1),
      contributionTypeId: z.string().optional(),
      status: z.string().optional(),
    })
    .passthrough(),
});

export const attendanceReportSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      startDate: z.string().min(1),
      endDate: z.string().min(1),
      eventType: z.string().optional(),
    })
    .passthrough(),
});

export const budgetPerformanceSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      startDate: z.string().min(1).optional(),
      endDate: z.string().min(1).optional(),
      budgetId: z.string().min(1).optional(),
    })
    .passthrough(),
});
