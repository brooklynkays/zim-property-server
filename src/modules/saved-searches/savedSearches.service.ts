import { AppError } from '../../lib/AppError';
import { savedSearchesRepository, SavedSearchRow } from './savedSearches.repository';

export const savedSearchesService = {
  async create(userId: string, input: Record<string, unknown>) {
    const row = await savedSearchesRepository.create(userId, input);
    return mapRow(row);
  },

  async list(userId: string) {
    const rows = await savedSearchesRepository.listByUser(userId);
    return rows.map(mapRow);
  },

  async delete(id: string, userId: string) {
    const row = await savedSearchesRepository.findById(id);
    if (!row) throw AppError.notFound('Saved search not found');
    if (row.user_id !== userId) throw AppError.forbidden();
    await savedSearchesRepository.delete(id);
  },
};

function mapRow(row: SavedSearchRow) {
  return {
    id: row.id,
    city: row.city,
    suburb: row.suburb,
    propertyType: row.property_type,
    listingType: row.listing_type,
    minPrice: row.min_price ? Number(row.min_price) : null,
    maxPrice: row.max_price ? Number(row.max_price) : null,
    minBedrooms: row.min_bedrooms,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}
