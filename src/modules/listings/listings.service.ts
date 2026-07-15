import { AppError } from '../../lib/AppError';
import { buildResponsiveUrl, deleteImage, generateUploadSignature } from '../../config/cloudinary';
import { matchSavedSearchesForListing } from '../../jobs/matchSavedSearches';
import { CreateListingInput, SearchListingsQuery, UpdateListingInput } from './listings.schema';
import { listingsRepository } from './listings.repository';
import { listingImagesRepository } from './listingImages.repository';
import { searchListings } from './listings.search';

export const listingsService = {
  async search(filters: SearchListingsQuery) {
    const { rows, total } = await searchListings(filters);
    return {
      listings: rows.map(mapSummary),
      meta: {
        page: filters.page,
        limit: filters.limit,
        total,
        hasMore: filters.page * filters.limit < total,
      },
    };
  },

  async getDetail(id: string, opts: { trackView: boolean }) {
    const listing = await listingsRepository.findById(id);
    if (!listing) throw AppError.notFound('Listing not found');

    if (opts.trackView) {
      // Fire-and-forget: a slow/failed view-count increment should never
      // block or fail the response to the person viewing the listing.
      listingsRepository.incrementViewCount(id).catch(() => {});
    }

    const [amenities, images] = await Promise.all([
      listingsRepository.getAmenities(id),
      listingImagesRepository.listByListing(id),
    ]);

    return mapDetail(listing, amenities, images);
  },

  async create(ownerId: string, input: CreateListingInput) {
    const listing = await listingsRepository.create(ownerId, input);
    return mapDetail(listing, [], []);
  },

  async update(id: string, ownerId: string, role: string, input: UpdateListingInput) {
    const listing = await listingsRepository.findById(id);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();

    await listingsRepository.update(id, input);
    return listingsService.getDetail(id, { trackView: false });
  },

  async updateStatus(id: string, ownerId: string, role: string, status: string) {
    const listing = await listingsRepository.findById(id);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();

    await listingsRepository.updateStatus(id, status);
  },

  async delete(id: string, ownerId: string, role: string) {
    const listing = await listingsRepository.findById(id);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();

    const images = await listingImagesRepository.listByListing(id);
    await listingsRepository.delete(id);
    // Best-effort Cloudinary cleanup after the DB row is gone — a stray
    // orphaned image in Cloudinary is a minor storage cost, not a bug worth
    // blocking deletion for.
    await Promise.allSettled(images.map((img) => deleteImage(img.cloudinary_public_id)));
  },

  async getMine(ownerId: string) {
    const rows = await listingsRepository.findMineByOwner(ownerId);
    return rows.map(mapSummary);
  },

  async getUploadSignature(listingId: string, ownerId: string, role: string) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();
    return generateUploadSignature(listingId);
  },

  async attachImages(
    listingId: string,
    ownerId: string,
    role: string,
    uploads: { publicId: string; secureUrl: string }[],
  ) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();

    const images = await listingImagesRepository.addMany(
      listingId,
      uploads.map((u) => ({
        publicId: u.publicId,
        url: u.secureUrl,
        thumbnailUrl: buildResponsiveUrl(u.publicId, 400),
      })),
    );

    // First image upload on a draft listing publishes it.
    if (listing.status === 'draft') {
      await listingsRepository.updateStatus(listingId, 'active');
      const published = await listingsRepository.findById(listingId);
      if (published) {
        matchSavedSearchesForListing(published).catch(() => {});
      }
    }

    return images;
  },

  async removeImage(listingId: string, imageId: string, ownerId: string, role: string) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id !== ownerId && role !== 'admin') throw AppError.forbidden();

    const image = await listingImagesRepository.findById(imageId);
    if (!image || image.listing_id !== listingId) throw AppError.notFound('Image not found');

    await listingImagesRepository.remove(imageId);
    await deleteImage(image.cloudinary_public_id).catch(() => {});
  },
};

export function mapSummary(row: import('./listings.repository').ListingSummaryRow) {
  return {
    id: row.id,
    title: row.title,
    propertyType: row.property_type,
    listingType: row.listing_type,
    status: row.status,
    price: Number(row.price),
    currency: row.currency,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sizeSqm: row.size_sqm ? Number(row.size_sqm) : null,
    city: row.city,
    suburb: row.suburb,
    viewCount: row.view_count,
    favoriteCount: row.favorite_count,
    createdAt: row.created_at,
    latitude: row.latitude,
    longitude: row.longitude,
    coverImageUrl: row.cover_image_url,
    distanceMeters: row.distance_meters ?? null,
  };
}

function mapDetail(
  row: import('./listings.repository').ListingDetailRow,
  amenities: { id: number; name: string; icon_name: string | null }[],
  images: import('./listingImages.repository').ListingImageRow[],
) {
  return {
    ...mapSummary(row),
    description: row.description,
    landmark: row.landmark,
    addressLine: row.address_line,
    priceNegotiable: row.price_negotiable,
    ownerId: row.owner_id,
    amenities: amenities.map((a) => ({ id: a.id, name: a.name, iconName: a.icon_name })),
    images: images.map((img) => ({
      id: img.id,
      url: img.url,
      thumbnailUrl: img.thumbnail_url,
      isCover: img.is_cover,
      displayOrder: img.display_order,
    })),
  };
}
