import { z } from 'zod';

export const listNotificationsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      unread: z.enum(['true', 'false']).optional(),
      type: z.string().optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const notificationIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const broadcastSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    title: z.string().min(1).max(200),
    message: z.string().min(1).max(2000),
    targetRole: z
      .enum([
        'SUPER_ADMIN',
        'CHOIR_PRESIDENT',
        'TREASURER',
        'SECRETARY',
        'CHOIR_TRAINER',
        'DEPARTMENT_LEADER',
        'MEMBER',
      ])
      .optional(),
  }),
});
