import { z } from 'zod';

const voicePartEnum = z.enum(['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS']);

export const eventAttendanceSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ eventId: z.string().min(1) }),
});

export const saveAttendanceSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ eventId: z.string().min(1) }),
  body: z.object({
    records: z.array(
      z.object({
        memberId: z.string().min(1),
        present: z.boolean(),
        notes: z.string().max(500).optional(),
      }),
    ),
  }),
});

export const quickAddMemberSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ eventId: z.string().min(1) }),
  body: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    voicePart: voicePartEnum.optional(),
    phone: z.string().max(30).optional(),
    present: z.boolean().optional(),
  }),
});

export const qrScanSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    qrToken: z.string().min(1),
    eventId: z.string().min(1),
  }),
});

export const memberAttendanceSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ memberId: z.string().min(1) }),
});

export const declareAvailabilitySchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ eventId: z.string().min(1) }),
  body: z.object({
    available: z.boolean(),
    reason: z.string().max(500).optional(),
  }),
});

export const myEventAvailabilitySchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ eventId: z.string().min(1) }),
});

export const attendanceReportSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      eventType: z.enum(['MASS', 'REHEARSAL', 'MEETING', 'EVENT']).optional(),
      dateFrom: z.string().optional(),
      dateTo: z.string().optional(),
    })
    .passthrough(),
});
