import { query } from '../../config/db';

export interface ReportRow {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: string;
  note: string | null;
  status: 'pending' | 'reviewed' | 'dismissed' | 'action_taken';
  created_at: string;
  resolved_at: string | null;
  listing_title?: string;
}

export const reportsRepository = {
  async create(listingId: string, reporterId: string, reason: string, note: string | null): Promise<ReportRow> {
    const rows = await query<ReportRow>(
      `INSERT INTO reports (listing_id, reporter_id, reason, note) VALUES ($1, $2, $3, $4) RETURNING *`,
      [listingId, reporterId, reason, note],
    );
    return rows[0]!;
  },

  async list(status: string | undefined, limit: number, offset: number): Promise<{ rows: ReportRow[]; total: number }> {
    const whereClause = status ? 'WHERE r.status = $1' : '';
    const params = status ? [status, limit, offset] : [limit, offset];
    const limitIdx = status ? 2 : 1;
    const offsetIdx = status ? 3 : 2;

    const rows = await query<ReportRow>(
      `SELECT r.*, l.title AS listing_title FROM reports r
       JOIN listings l ON l.id = r.listing_id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params,
    );

    const countRows = await query<{ count: string }>(
      `SELECT COUNT(*) as count FROM reports r ${whereClause}`,
      status ? [status] : [],
    );

    return { rows, total: Number(countRows[0]?.count ?? 0) };
  },

  async updateStatus(id: string, status: string): Promise<void> {
    await query('UPDATE reports SET status = $2, resolved_at = now() WHERE id = $1', [id, status]);
  },
};
