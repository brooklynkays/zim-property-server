import { query, withTransaction } from '../../config/db';
import { ListingSummaryRow } from '../listings/listings.repository';

export const favoritesRepository = {
  async isFavorited(userId: string, listingId: string): Promise<boolean> {
    const rows = await query('SELECT 1 FROM favorites WHERE user_id = $1 AND listing_id = $2', [userId, listingId]);
    return rows.length > 0;
  },

  /**
   * Wrapped in a transaction so the favorites row and the denormalized
   * favorite_count on listings never drift apart, even under concurrent
   * favorites/unfavorites on a popular listing.
   */
  async add(userId: string, listingId: string): Promise<void> {
    await withTransaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO favorites (user_id, listing_id) VALUES ($1, $2)
         ON CONFLICT (user_id, listing_id) DO NOTHING RETURNING user_id`,
        [userId, listingId],
      );
      if ((inserted.rowCount ?? 0) > 0) {
        await client.query('UPDATE listings SET favorite_count = favorite_count + 1 WHERE id = $1', [listingId]);
      }
    });
  },

  async remove(userId: string, listingId: string): Promise<void> {
    await withTransaction(async (client) => {
      const deleted = await client.query('DELETE FROM favorites WHERE user_id = $1 AND listing_id = $2', [
        userId,
        listingId,
      ]);
      if ((deleted.rowCount ?? 0) > 0) {
        await client.query(
          'UPDATE listings SET favorite_count = GREATEST(favorite_count - 1, 0) WHERE id = $1',
          [listingId],
        );
      }
    });
  },

  async listByUser(userId: string): Promise<ListingSummaryRow[]> {
    return query<ListingSummaryRow>(
      `SELECT l.*, ST_Y(l.location::geometry) AS latitude, ST_X(l.location::geometry) AS longitude,
         (SELECT url FROM listing_images WHERE listing_id = l.id ORDER BY is_cover DESC, display_order ASC LIMIT 1) AS cover_image_url
       FROM listings l
       JOIN favorites f ON f.listing_id = l.id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [userId],
    );
  },
};
