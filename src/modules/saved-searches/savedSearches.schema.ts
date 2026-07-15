import { z } from 'zod';

const propertyTypeEnum = z.enum([
  'house',
  'apartment',
  'student_accommodation',
  'commercial_shop',
  'office',
  'industrial',
  'land',
]);
const listingTypeEnum = z.enum(['rent', 'sale']);

export const createSavedSearchSchema = z.object({
  body: z.object({
    city: z.string().max(80).optional(),
    suburb: z.string().max(100).optional(),
    propertyType: propertyTypeEnum.optional(),
    listingType: listingTypeEnum.optional(),
    minPrice: z.number().nonnegative().optional(),
    maxPrice: z.number().positive().optional(),
    minBedrooms: z.number().int().min(0).optional(),
  }),
});

export const savedSearchIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});
