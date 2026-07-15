import { firebaseMessaging } from '../../config/firebase';
import { logger } from '../../lib/logger';
import { notificationsRepository, NotificationRow } from './notifications.repository';

export const notificationsService = {
  async list(userId: string) {
    const rows = await notificationsRepository.listByUser(userId);
    return rows.map(mapNotification);
  },

  async markRead(id: string, userId: string) {
    await notificationsRepository.markRead(id, userId);
  },

  async markAllRead(userId: string) {
    await notificationsRepository.markAllRead(userId);
  },
};

/**
 * Shared helper other modules (viewing-requests, jobs/matchSavedSearches)
 * call to notify a user. Always writes the in-app notification row first —
 * that's the durable record — then best-effort sends a push. A push failure
 * (stale token, user never granted permission, etc.) never throws, since
 * the in-app notification is what actually matters.
 */
export async function notifyUser(
  userId: string,
  input: { type: string; title: string; body: string; relatedListingId?: string },
): Promise<void> {
  await notificationsRepository.create({ userId, ...input });

  const fcmToken = await notificationsRepository.getUserFcmToken(userId);
  if (!fcmToken) return;

  try {
    await firebaseMessaging.send({
      token: fcmToken,
      notification: { title: input.title, body: input.body },
      data: input.relatedListingId ? { listingId: input.relatedListingId, type: input.type } : { type: input.type },
    });
  } catch (err) {
    logger.warn({ err, userId }, 'Push notification failed (non-fatal)');
  }
}

function mapNotification(row: NotificationRow) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    relatedListingId: row.related_listing_id,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}
