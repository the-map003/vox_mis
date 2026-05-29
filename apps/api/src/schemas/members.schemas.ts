import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);
const emptyToNull = (v: unknown) => (v === '' ? null : v);

const memberProfileFields = {
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  middleName: z.preprocess(emptyToNull, z.string().nullable().optional()),
  gender: z.preprocess(emptyToNull, z.enum(['MALE', 'FEMALE', 'OTHER']).nullable().optional()),
  dateOfBirth: z.string().datetime().nullable().optional(),
  phone: z.preprocess(emptyToNull, z.string().nullable().optional()),
  whatsappNumber: z.preprocess(emptyToNull, z.string().nullable().optional()),
  alternatePhone: z.preprocess(emptyToNull, z.string().nullable().optional()),
  email: z.preprocess(emptyToNull, z.string().email().nullable().optional()),
  address: z.preprocess(emptyToNull, z.string().nullable().optional()),
  city: z.preprocess(emptyToNull, z.string().nullable().optional()),
  country: z.preprocess(emptyToNull, z.string().nullable().optional()),
  occupation: z.preprocess(emptyToNull, z.string().nullable().optional()),
  skills: z.array(z.string()).default([]),
  voicePart: z.preprocess(
    emptyToNull,
    z.enum(['SOPRANO', 'MEZZO_SOPRANO', 'ALTO', 'TENOR', 'BARITONE', 'BASS']).nullable().optional(),
  ),
  departmentId: z.preprocess(emptyToNull, z.string().nullable().optional()),
  joinDate: z.string().datetime().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ALUMNI']).optional(),
  isBaptized: z.boolean().optional(),
  isConfirmed: z.boolean().optional(),
  emergencyContactName: z.preprocess(emptyToNull, z.string().nullable().optional()),
  emergencyContactPhone: z.preprocess(emptyToNull, z.string().nullable().optional()),
  notes: z.preprocess(emptyToNull, z.string().nullable().optional()),
};

export const listMembersSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional(),
      q: z.string().optional(),
      status: z.string().optional(),
      voicePart: z.string().optional(),
      departmentId: z.string().optional(),
      year: z.string().optional(),
    })
    .passthrough(),
});

export const createMemberSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ...memberProfileFields,

    // account
    accountEmail: z.string().email(),
    role: z.enum([
      'SUPER_ADMIN',
      'CHOIR_PRESIDENT',
      'TREASURER',
      'SECRETARY',
      'CHOIR_TRAINER',
      'DEPARTMENT_LEADER',
      'MEMBER',
    ]),
    tempPassword: z.string().min(8),
  }),
});

export const updateMemberSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z
    .object({
      ...memberProfileFields,
      accountEmail: z.preprocess(emptyToUndefined, z.string().email().optional()),
      role: z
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
      tempPassword: z.string().min(8).optional(),
    })
    .partial()
    .refine((b) => Object.keys(b).length > 0, { message: 'At least one field is required' }),
});

export const memberIdParamSchema = z.object({
  body: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
});

export const memberStatusSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ALUMNI']),
  }),
});

export const bulkDeleteMembersSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    ids: z.array(z.string().min(1)).min(1),
  }),
});

