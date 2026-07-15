import { z } from 'zod';

const reasonEnum = z.enum(['fake', 'already_rented', 'scam', 'wrong_info', 'other']);

export const createReportSchema = z.object({
  params: z.object({ id: z.string().uuid() }), // listing id
  body: z.object({
    reason: reasonEnum,
    note: z.string().max(500).optional(),
  }),
});

export const listReportsQuerySchema = z.object({
  query: z.object({
    status: z.enum(['pending', 'reviewed', 'dismissed', 'action_taken']).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  }),
});

export const updateReportSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(['reviewed', 'dismissed', 'action_taken']),
  }),
});
