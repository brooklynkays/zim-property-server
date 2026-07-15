import { z } from 'zod';

export const userIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const suspendUserSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ suspended: z.boolean() }),
});
