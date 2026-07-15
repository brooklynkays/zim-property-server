import { query } from '../../config/db';
import { AppError } from '../../lib/AppError';
import { listingsRepository } from '../listings/listings.repository';
import { reportsRepository, ReportRow } from './reports.repository';

const AUTO_SUSPEND_THRESHOLD = 5;

export const reportsService = {
  async create(listingId: string, reporterId: string, reason: string, note?: string) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');

    const report = await reportsRepository.create(listingId, reporterId, reason, note ?? null);

    // Simple abuse circuit-breaker: enough independent pending reports on
    // THIS listing auto-hides it pending manual admin review, rather than
    // waiting for an admin to notice a bad listing days later.
    const countRows = await query<{ count: string }>(
      `SELECT COUNT(*) as count FROM reports WHERE listing_id = $1 AND status = 'pending'`,
      [listingId],
    );
    const reportsForThisListing = Number(countRows[0]?.count ?? 0);
    if (reportsForThisListing >= AUTO_SUSPEND_THRESHOLD) {
      await listingsRepository.updateStatus(listingId, 'suspended');
    }

    return mapReport(report);
  },

  async list(status: string | undefined, page: number, limit: number) {
    const { rows, total } = await reportsRepository.list(status, limit, (page - 1) * limit);
    return {
      reports: rows.map(mapReport),
      meta: { page, limit, total, hasMore: page * limit < total },
    };
  },

  async updateStatus(id: string, status: string) {
    await reportsRepository.updateStatus(id, status);
  },
};

function mapReport(row: ReportRow) {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    reporterId: row.reporter_id,
    reason: row.reason,
    note: row.note,
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
  };
}
