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
const currencyEnum = z.enum(['USD', 'ZWL']);
const listingStatusEnum = z.enum(['active', 'rented', 'sold', 'suspended', 'draft']);

export const createListingSchema = z.object({
  body: z.object({
    title: z.string().min(5).max(150),
    description: z.string().min(20).max(4000),
    propertyType: propertyTypeEnum,
    listingType: listingTypeEnum,
    price: z.number().positive(),
    currency: currencyEnum.default('USD'),
    priceNegotiable: z.boolean().default(false),
    bedrooms: z.number().int().min(0).max(20).optional(),
    bathrooms: z.number().int().min(0).max(20).optional(),
    sizeSqm: z.number().positive().optional(),
    city: z.string().min(2).max(80),
    suburb: z.string().min(2).max(100),
    landmark: z.string().max(150).optional(),
    addressLine: z.string().max(255).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    amenityIds: z.array(z.number().int().positive()).max(30).default([]),
  }),
});

export const updateListingSchema = z.object({
  body: createListingSchema.shape.body.partial(),
  params: z.object({ id: z.string().uuid() }),
});

export const updateListingStatusSchema = z.object({
  body: z.object({ status: listingStatusEnum }),
  params: z.object({ id: z.string().uuid() }),
});

export const listingIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const searchListingsSchema = z.object({
  query: z.object({
    city: z.string().optional(),
    suburb: z.string().optional(),
    propertyType: propertyTypeEnum.optional(),
    listingType: listingTypeEnum.optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    currency: currencyEnum.optional(),
    minBedrooms: z.coerce.number().int().min(0).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().positive().max(200).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
  }),
});

export type CreateListingInput = z.infer<typeof createListingSchema>['body'];
export type UpdateListingInput = z.infer<typeof updateListingSchema>['body'];
export type SearchListingsQuery = z.infer<typeof searchListingsSchema>['query'];
