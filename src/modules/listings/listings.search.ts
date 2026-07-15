import { query } from '../../config/db';
import { SearchListingsQuery } from './listings.schema';
import { ListingSummaryRow } from './listings.repository';

/**
 * Builds the search query dynamically based on whichever filters were
 * provided. Every filter is an additive AND clause with parameterized
 * values — never string-interpolated — to rule out SQL injection.
 *
 * When lat/lng/radiusKm are given, we switch the WHERE (and the sort, if
 * sort=newest) to use PostGIS's ST_DWithin against the geography column,
 * which uses the GIST index created in the schema.
 */
export async function searchListings(
  filters: SearchListingsQuery,
): Promise<{ rows: ListingSummaryRow[]; total: number }> {
  const conditions: string[] = [`l.status = 'active'`];
  const params: unknown[] = [];

  function addCondition(clause: string, value: unknown) {
    params.push(value);
    conditions.push(clause.replace('?', `$${params.length}`));
  }

  if (filters.city) addCondition('l.city ILIKE ?', filters.city);
  if (filters.suburb) addCondition('l.suburb ILIKE ?', filters.suburb);
  if (filters.propertyType) addCondition('l.property_type = ?', filters.propertyType);
  if (filters.listingType) addCondition('l.listing_type = ?', filters.listingType);
  if (filters.currency) addCondition('l.currency = ?', filters.currency);
  if (filters.minPrice !== undefined) addCondition('l.price >= ?', filters.minPrice);
  if (filters.maxPrice !== undefined) addCondition('l.price <= ?', filters.maxPrice);
  if (filters.minBedrooms !== undefined) addCondition('l.bedrooms >= ?', filters.minBedrooms);

  let geoSelect = '';
  if (filters.lat !== undefined && filters.lng !== undefined) {
    const radiusMeters = (filters.radiusKm ?? 15) * 1000;
    params.push(filters.lng, filters.lat, radiusMeters);
    const lngIdx = params.length - 2;
    const latIdx = params.length - 1;
    const radiusIdx = params.length;
    conditions.push(`ST_DWithin(l.location, ST_MakePoint($${lngIdx}, $${latIdx})::geography, $${radiusIdx})`);
    geoSelect = `, ST_Distance(l.location, ST_MakePoint($${lngIdx}, $${latIdx})::geography) AS distance_meters`;
  }

  const whereClause = conditions.join(' AND ');

  const sortMap: Record<SearchListingsQuery['sort'], string> = {
    newest: filters.lat !== undefined ? 'distance_meters ASC' : 'l.created_at DESC',
    price_asc: 'l.price ASC',
    price_desc: 'l.price DESC',
  };

  const offset = (filters.page - 1) * filters.limit;
  params.push(filters.limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;

  const rows = await query<ListingSummaryRow>(
    `SELECT
       l.id, l.title, l.property_type, l.listing_type, l.status,
       l.price, l.currency, l.bedrooms, l.bathrooms, l.size_sqm,
       l.city, l.suburb, l.view_count, l.favorite_count, l.created_at,
       ST_Y(l.location::geometry) AS latitude,
       ST_X(l.location::geometry) AS longitude,
       (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY is_cover DESC, display_order ASC LIMIT 1) AS cover_image_url
       ${geoSelect}
     FROM listings l
     WHERE ${whereClause}
     ORDER BY ${sortMap[filters.sort]}
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    params,
  );

  // Count query reuses the same WHERE clause but without limit/offset/geo-select params.
  const countParams = params.slice(0, params.length - 2);
  const countRows = await query<{ count: string }>(
    `SELECT COUNT(*) as count FROM listings l WHERE ${whereClause}`,
    countParams,
  );

  return { rows, total: Number(countRows[0]?.count ?? 0) };
}
