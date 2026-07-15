import { query } from '../../config/db';

export interface ViewingRequestRow {
  id: string;
  listing_id: string;
  requester_id: string;
  proposed_time: string;
  status: 'requested' | 'confirmed' | 'declined' | 'completed' | 'cancelled';
  note: string | null;
  created_at: string;
  // joined fields, present on list queries
  listing_title?: string;
  listing_owner_id?: string;
  requester_name?: string;
  requester_phone?: string;
}

export const viewingRequestsRepository = {
  async create(listingId: string, requesterId: string, proposedTime: string, note: string | null) {
    const rows = await query<ViewingRequestRow>(
      `INSERT INTO viewing_requests (listing_id, requester_id, proposed_time, note)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [listingId, requesterId, proposedTime, note],
    );
    return rows[0]!;
  },

  async findById(id: string): Promise<ViewingRequestRow | undefined> {
    const rows = await query<ViewingRequestRow>(
      `SELECT vr.*, l.owner_id AS listing_owner_id, l.title AS listing_title
       FROM viewing_requests vr JOIN listings l ON l.id = vr.listing_id
       WHERE vr.id = $1`,
      [id],
    );
    return rows[0];
  },

  async listByRequester(requesterId: string): Promise<ViewingRequestRow[]> {
    return query<ViewingRequestRow>(
      `SELECT vr.*, l.title AS listing_title, l.owner_id AS listing_owner_id
       FROM viewing_requests vr JOIN listings l ON l.id = vr.listing_id
       WHERE vr.requester_id = $1 ORDER BY vr.proposed_time DESC`,
      [requesterId],
    );
  },

  async listByListingOwner(ownerId: string): Promise<ViewingRequestRow[]> {
    return query<ViewingRequestRow>(
      `SELECT vr.*, l.title AS listing_title, u.full_name AS requester_name, u.phone_number AS requester_phone
       FROM viewing_requests vr
       JOIN listings l ON l.id = vr.listing_id
       JOIN users u ON u.id = vr.requester_id
       WHERE l.owner_id = $1
       ORDER BY vr.proposed_time DESC`,
      [ownerId],
    );
  },

  async updateStatus(id: string, status: string): Promise<void> {
    await query('UPDATE viewing_requests SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
  },
};
