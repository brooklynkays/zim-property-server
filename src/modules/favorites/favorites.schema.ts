import { z } from 'zod';

export const listingIdParamSchema = z.object({
  params: z.object({ listingId: z.string().uuid() }),
});
