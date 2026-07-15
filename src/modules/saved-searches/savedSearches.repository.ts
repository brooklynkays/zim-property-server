import { query } from '../../config/db';

export interface SavedSearchRow {
  id: string;
  user_id: string;
  city: string | null;
  suburb: string | null;
  property_type: string | null;
  listing_type: string | null;
  min_price: string | null;
  max_price: string | null;
  min_bedrooms: number | null;
  is_active: boolean;
  created_at: string;
}

export const savedSearchesRepository = {
  async create(userId: string, input: Record<string, unknown>): Promise<SavedSearchRow> {
    const rows = await query<SavedSearchRow>(
      `INSERT INTO saved_searches (user_id, city, suburb, property_type, listing_type, min_price, max_price, min_bedrooms)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        userId,
        input.city ?? null,
        input.suburb ?? null,
        input.propertyType ?? null,
        input.listingType ?? null,
        input.minPrice ?? null,
        input.maxPrice ?? null,
        input.minBedrooms ?? null,
      ],
    );
    return rows[0]!;
  },

  async listByUser(userId: string): Promise<SavedSearchRow[]> {
    return query<SavedSearchRow>('SELECT * FROM saved_searches WHERE user_id = $1 ORDER BY created_at DESC', [
      userId,
    ]);
  },

  async findById(id: string): Promise<SavedSearchRow | undefined> {
    const rows = await query<SavedSearchRow>('SELECT * FROM saved_searches WHERE id = $1', [id]);
    return rows[0];
  },

  async delete(id: string): Promise<void> {
    await query('DELETE FROM saved_searches WHERE id = $1', [id]);
  },

  /**
   * Used by the matchSavedSearches job: finds active saved searches whose
   * criteria a newly-created listing satisfies. Every filter field is
   * optional on a saved search — NULL means "any" for that field.
   */
  async findMatchingListing(listing: {
    city: string;
    suburb: string;
    property_type: string;
    listing_type: string;
    price: string;
    bedrooms: number | null;
  }): Promise<SavedSearchRow[]> {
    return query<SavedSearchRow>(
      `SELECT * FROM saved_searches
       WHERE is_active = TRUE
         AND (city IS NULL OR city ILIKE $1)
         AND (suburb IS NULL OR suburb ILIKE $2)
         AND (property_type IS NULL OR property_type = $3)
         AND (listing_type IS NULL OR listing_type = $4)
         AND (min_price IS NULL OR min_price <= $5)
         AND (max_price IS NULL OR max_price >= $5)
         AND (min_bedrooms IS NULL OR min_bedrooms <= $6)`,
      [listing.city, listing.suburb, listing.property_type, listing.listing_type, listing.price, listing.bedrooms],
    );
  },
};
