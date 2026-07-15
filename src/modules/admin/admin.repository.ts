import { query } from '../../config/db';

export const adminRepository = {
  async listUsers(limit: number, offset: number) {
    return query(
      `SELECT id, full_name, email, phone_number, role, is_verified, is_suspended, created_at
       FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
  },

  async setUserSuspended(id: string, suspended: boolean): Promise<void> {
    await query('UPDATE users SET is_suspended = $2, updated_at = now() WHERE id = $1', [id, suspended]);
  },

  async platformStats() {
    const rows = await query<{
      total_users: string;
      total_listings: string;
      active_listings: string;
      pending_reports: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM listings) AS total_listings,
        (SELECT COUNT(*) FROM listings WHERE status = 'active') AS active_listings,
        (SELECT COUNT(*) FROM reports WHERE status = 'pending') AS pending_reports
    `);
    const row = rows[0]!;
    return {
      totalUsers: Number(row.total_users),
      totalListings: Number(row.total_listings),
      activeListings: Number(row.active_listings),
      pendingReports: Number(row.pending_reports),
    };
  },
};
