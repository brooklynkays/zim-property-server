import { query } from '../../config/db';

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  related_listing_id: string | null;
  is_read: boolean;
  created_at: string;
}

export const notificationsRepository = {
  async create(input: {
    userId: string;
    type: string;
    title: string;
    body: string;
    relatedListingId?: string | null;
  }): Promise<NotificationRow> {
    const rows = await query<NotificationRow>(
      `INSERT INTO notifications (user_id, type, title, body, related_listing_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [input.userId, input.type, input.title, input.body, input.relatedListingId ?? null],
    );
    return rows[0]!;
  },

  async listByUser(userId: string, limit = 50): Promise<NotificationRow[]> {
    return query<NotificationRow>(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [userId, limit],
    );
  },

  async markRead(id: string, userId: string): Promise<void> {
    await query('UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2', [id, userId]);
  },

  async markAllRead(userId: string): Promise<void> {
    await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [userId]);
  },

  async getUserFcmToken(userId: string): Promise<string | null> {
    const rows = await query<{ fcm_token: string | null }>('SELECT fcm_token FROM users WHERE id = $1', [userId]);
    return rows[0]?.fcm_token ?? null;
  },
};
