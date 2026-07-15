import { query, withTransaction } from '../../config/db';
import { CreateListingInput } from './listings.schema';

export interface ListingSummaryRow {
  id: string;
  title: string;
  property_type: string;
  listing_type: string;
  status: string;
  price: string;
  currency: string;
  bedrooms: number | null;
  bathrooms: number | null;
  size_sqm: string | null;
  city: string;
  suburb: string;
  view_count: number;
  favorite_count: number;
  created_at: string;
  latitude: number;
  longitude: number;
  cover_image_url: string | null;
  distance_meters?: number;
}

export interface ListingDetailRow extends ListingSummaryRow {
  description: string;
  landmark: string | null;
  address_line: string | null;
  price_negotiable: boolean;
  owner_id: string;
}

export const listingsRepository = {
  async findById(id: string): Promise<ListingDetailRow | undefined> {
    const rows = await query<ListingDetailRow>(
      `SELECT l.*, ST_Y(l.location::geometry) AS latitude, ST_X(l.location::geometry) AS longitude
       FROM listings l WHERE l.id = $1`,
      [id],
    );
    return rows[0];
  },

  async create(ownerId: string, input: CreateListingInput): Promise<ListingDetailRow> {
    return withTransaction(async (client) => {
      const listingResult = await client.query(
        `INSERT INTO listings (
           owner_id, title, description, property_type, listing_type, status,
           price, currency, price_negotiable, bedrooms, bathrooms, size_sqm,
           city, suburb, landmark, address_line, location, expires_at
         ) VALUES (
           $1, $2, $3, $4, $5, 'draft',
           $6, $7, $8, $9, $10, $11,
           $12, $13, $14, $15, ST_MakePoint($16, $17)::geography, now() + interval '90 days'
         ) RETURNING *`,
        [
          ownerId,
          input.title,
          input.description,
          input.propertyType,
          input.listingType,
          input.price,
          input.currency,
          input.priceNegotiable,
          input.bedrooms ?? null,
          input.bathrooms ?? null,
          input.sizeSqm ?? null,
          input.city,
          input.suburb,
          input.landmark ?? null,
          input.addressLine ?? null,
          input.longitude,
          input.latitude,
        ],
      );
      const listing = listingResult.rows[0];

      if (input.amenityIds.length > 0) {
        const values = input.amenityIds.map((_, i) => `($1, $${i + 2})`).join(', ');
        await client.query(
          `INSERT INTO listing_amenities (listing_id, amenity_id) VALUES ${values}`,
          [listing.id, ...input.amenityIds],
        );
      }

      return listing;
    });
  },

  async update(id: string, fields: Record<string, unknown>): Promise<void> {
    const keys = Object.keys(fields).filter((k) => k !== 'latitude' && k !== 'longitude' && k !== 'amenityIds');
    const setParts = keys.map((key, i) => `${toSnakeCase(key)} = $${i + 2}`);
    const values = keys.map((key) => fields[key]);

    // Location needs special handling since it's a computed geography column.
    if (fields.latitude !== undefined && fields.longitude !== undefined) {
      setParts.push(`location = ST_MakePoint($${values.length + 2}, $${values.length + 3})::geography`);
      values.push(fields.longitude, fields.latitude);
    }

    if (setParts.length === 0) return;

    await query(`UPDATE listings SET ${setParts.join(', ')}, updated_at = now() WHERE id = $1`, [id, ...values]);
  },

  async updateStatus(id: string, status: string): Promise<void> {
    await query('UPDATE listings SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
  },

  async delete(id: string): Promise<void> {
    await query('DELETE FROM listings WHERE id = $1', [id]);
  },

  async incrementViewCount(id: string): Promise<void> {
    await query('UPDATE listings SET view_count = view_count + 1 WHERE id = $1', [id]);
  },

  async findMineByOwner(ownerId: string): Promise<ListingSummaryRow[]> {
    return query<ListingSummaryRow>(
      `SELECT l.*, ST_Y(l.location::geometry) AS latitude, ST_X(l.location::geometry) AS longitude,
         (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY is_cover DESC, display_order ASC LIMIT 1) AS cover_image_url
       FROM listings l WHERE l.owner_id = $1 ORDER BY l.created_at DESC`,
      [ownerId],
    );
  },

  async getAmenities(listingId: string): Promise<{ id: number; name: string; icon_name: string | null }[]> {
    return query(
      `SELECT a.id, a.name, a.icon_name FROM amenities a
       JOIN listing_amenities la ON la.amenity_id = a.id
       WHERE la.listing_id = $1`,
      [listingId],
    );
  },
};

function toSnakeCase(camel: string): string {
  return camel.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
