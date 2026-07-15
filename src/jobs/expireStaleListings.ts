import cron from 'node-cron';
import { query } from '../config/db';
import { logger } from '../lib/logger';

/**
 * Zimbabwean listings frequently go stale (property rented/sold but the ad
 * left up), which erodes trust in search results. Anything past its
 * expires_at (set to +90 days on creation) is auto-suspended, which hides
 * it from search but preserves the row so the owner can reactivate/renew
 * from their dashboard rather than losing the listing entirely.
 */
export async function expireStaleListings(): Promise<number> {
  const result = await query<{ id: string }>(
    `UPDATE listings
     SET status = 'suspended', updated_at = now()
     WHERE status = 'active' AND expires_at < now()
     RETURNING id`,
  );
  if (result.length > 0) {
    logger.info(`Auto-expired ${result.length} stale listing(s)`);
  }
  return result.length;
}

/** Runs once daily at 02:00 server time — low-traffic window. */
export function scheduleExpireStaleListings() {
  cron.schedule('0 2 * * *', () => {
    expireStaleListings().catch((err) => logger.error({ err }, 'expireStaleListings job failed'));
  });
}
