import { query } from '../../config/db';

export interface ListingImageRow {
  id: string;
  listing_id: string;
  cloudinary_public_id: string;
  url: string;
  thumbnail_url: string;
  display_order: number;
  is_cover: boolean;
}

export const listingImagesRepository = {
  async addMany(
    listingId: string,
    images: { publicId: string; url: string; thumbnailUrl: string }[],
  ): Promise<ListingImageRow[]> {
    const existing = await query<{ count: string }>(
      'SELECT COUNT(*) as count FROM listing_images WHERE listing_id = $1',
      [listingId],
    );
    const startOrder = Number(existing[0]?.count ?? 0);

    const rows: ListingImageRow[] = [];
    for (let i = 0; i < images.length; i++) {
      const img = images[i]!;
      const isFirstEver = startOrder === 0 && i === 0;
      const inserted = await query<ListingImageRow>(
        `INSERT INTO listing_images (listing_id, cloudinary_public_id, url, thumbnail_url, display_order, is_cover)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [listingId, img.publicId, img.url, img.thumbnailUrl, startOrder + i, isFirstEver],
      );
      rows.push(inserted[0]!);
    }
    return rows;
  },

  async findById(imageId: string): Promise<ListingImageRow | undefined> {
    const rows = await query<ListingImageRow>('SELECT * FROM listing_images WHERE id = $1', [imageId]);
    return rows[0];
  },

  async remove(imageId: string): Promise<void> {
    await query('DELETE FROM listing_images WHERE id = $1', [imageId]);
  },

  async reorder(listingId: string, orderedImageIds: string[], coverImageId: string): Promise<void> {
    for (let i = 0; i < orderedImageIds.length; i++) {
      await query(
        'UPDATE listing_images SET display_order = $1, is_cover = $2 WHERE id = $3 AND listing_id = $4',
        [i, orderedImageIds[i] === coverImageId, orderedImageIds[i], listingId],
      );
    }
  },

  async listByListing(listingId: string): Promise<ListingImageRow[]> {
    return query<ListingImageRow>(
      'SELECT * FROM listing_images WHERE listing_id = $1 ORDER BY display_order ASC',
      [listingId],
    );
  },
};
