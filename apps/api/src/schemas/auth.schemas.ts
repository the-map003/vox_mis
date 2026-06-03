import { z } from 'zod';

const passwordPolicy = z
  .string()
  .min(8)
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[0-9]/, 'Must contain a number')
  .regex(/[^A-Za-z0-9]/, 'Must contain a special character');

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email().trim().toLowerCase(),
    password: z.string().min(1),
    rememberMe: z
      .union([z.boolean(), z.literal('true'), z.literal('false')])
      .optional()
      .transform((v) => v === true || v === 'true')
      .default(false),
  }),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

export const updateProfileSchema = z.object({
  body: z.object({
    email: z.string().email().trim().toLowerCase().optional(),
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phone: z.string().nullable().optional(),
    whatsappNumber: z.string().nullable().optional(),
  }),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: passwordPolicy,
  }),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email().trim().toLowerCase(),
  }),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(10),
    newPassword: passwordPolicy,
  }),
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
});

