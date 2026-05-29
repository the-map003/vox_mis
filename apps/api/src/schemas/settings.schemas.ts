import { z } from 'zod';

export const updateOrgSettingsSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    choirName: z.string().min(1).max(200).optional(),
    tagline: z.string().max(500).optional(),
    address: z.string().max(500).optional(),
    phone: z.string().max(50).optional(),
    email: z.string().email().optional(),
    website: z.string().url().optional(),
    currency: z.string().min(1).max(10).optional(),
    currencySymbol: z.string().min(1).max(10).optional(),
    dateFormat: z.string().min(1).max(20).optional(),
    fiscalYearStart: z.number().int().min(1).max(12).optional(),
    timezone: z.string().min(1).max(100).optional(),
  }),
});

export const inviteUserSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    email: z.string().email().trim().toLowerCase(),
    role: z.enum([
      'SUPER_ADMIN',
      'CHOIR_PRESIDENT',
      'TREASURER',
      'SECRETARY',
      'CHOIR_TRAINER',
      'DEPARTMENT_LEADER',
      'MEMBER',
    ]),
  }),
});

export const changeUserRoleSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    role: z.enum([
      'SUPER_ADMIN',
      'CHOIR_PRESIDENT',
      'TREASURER',
      'SECRETARY',
      'CHOIR_TRAINER',
      'DEPARTMENT_LEADER',
      'MEMBER',
    ]),
  }),
});

export const deactivateUserSchema = z.object({
  query: z.object({}).passthrough(),
  body: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const listAuditLogsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      entity: z.string().optional(),
      userId: z.string().optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const contributionTypeIdParamSchema = z.object({
  query: z.object({}).passthrough(),
  body: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const createContributionTypeSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    defaultAmount: z.number().positive(),
    isRecurring: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const updateContributionTypeSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    defaultAmount: z.number().positive().optional(),
    isRecurring: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});
