import { z } from 'zod';

export const createViewingRequestSchema = z.object({
  params: z.object({ id: z.string().uuid() }), // listing id
  body: z.object({
    proposedTime: z.string().datetime({ message: 'proposedTime must be an ISO 8601 datetime' }),
    note: z.string().max(500).optional(),
  }),
});

export const updateViewingRequestStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }), // viewing request id
  body: z.object({
    status: z.enum(['confirmed', 'declined', 'completed', 'cancelled']),
  }),
});
