import { z } from 'zod';

export const listEventsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      type: z.enum(['MASS', 'REHEARSAL', 'MEETING', 'EVENT']).optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
      upcoming: z.enum(['true', 'false']).optional(),
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});

export const createEventSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    type: z.enum(['MASS', 'REHEARSAL', 'MEETING', 'EVENT']),
    eventDate: z.string().datetime(),
    endDate: z.string().datetime().optional(),
    location: z.string().optional(),
    isRecurring: z.boolean().optional(),
    recurringPattern: z.string().optional(),
  }),
});

export const updateEventSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: createEventSchema.shape.body.partial(),
});

export const eventIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const bulkDeleteEventsSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
  }),
});

export const calendarEventsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      year: z.string().optional(),
      month: z.string().optional(),
    })
    .passthrough(),
});
