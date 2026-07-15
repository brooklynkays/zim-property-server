import { z } from 'zod';

export const syncUserSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(120),
    phoneNumber: z
      .string()
      .regex(/^\+263\d{9}$/, 'Phone number must be in E.164 format, e.g. +263771234567'),
    role: z.enum(['buyer', 'owner', 'agent']).default('buyer'),
    agencyName: z.string().max(150).optional(),
  }),
});

export const updateUserSchema = z.object({
  body: z
    .object({
      fullName: z.string().min(2).max(120).optional(),
      avatarUrl: z.string().url().optional(),
      agencyName: z.string().max(150).optional(),
      fcmToken: z.string().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' }),
});

export const userIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type SyncUserInput = z.infer<typeof syncUserSchema>['body'];
export type UpdateUserInput = z.infer<typeof updateUserSchema>['body'];
