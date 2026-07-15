import { AppError } from '../../lib/AppError';
import { listingsRepository } from '../listings/listings.repository';
import { notifyUser } from '../notifications/notifications.service';
import { viewingRequestsRepository, ViewingRequestRow } from './viewingRequests.repository';

export const viewingRequestsService = {
  async create(listingId: string, requesterId: string, proposedTime: string, note?: string) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');
    if (listing.owner_id === requesterId) {
      throw AppError.badRequest('You cannot schedule a viewing on your own listing');
    }

    const created = await viewingRequestsRepository.create(listingId, requesterId, proposedTime, note ?? null);

    // Fire-and-forget notification to the owner — a failure here shouldn't
    // fail the viewing request itself.
    notifyUser(listing.owner_id, {
      type: 'viewing_requested',
      title: 'New viewing request',
      body: `Someone requested a viewing for "${listing.title}"`,
      relatedListingId: listingId,
    }).catch(() => {});

    return mapRow(created);
  },

  async listMine(requesterId: string) {
    const rows = await viewingRequestsRepository.listByRequester(requesterId);
    return rows.map(mapRow);
  },

  async listReceived(ownerId: string) {
    const rows = await viewingRequestsRepository.listByListingOwner(ownerId);
    return rows.map(mapRow);
  },

  async updateStatus(id: string, actingUserId: string, actingUserRole: string, status: string) {
    const request = await viewingRequestsRepository.findById(id);
    if (!request) throw AppError.notFound('Viewing request not found');

    // Only the LISTING OWNER (not the requester) can confirm/decline — the
    // requester can only cancel their own request.
    const isOwner = request.listing_owner_id === actingUserId || actingUserRole === 'admin';
    const isRequester = request.requester_id === actingUserId;

    if (status === 'cancelled') {
      if (!isRequester && !isOwner) throw AppError.forbidden();
    } else if (!isOwner) {
      throw AppError.forbidden('Only the listing owner can confirm or decline a viewing request');
    }

    await viewingRequestsRepository.updateStatus(id, status);

    if (status === 'confirmed' || status === 'declined') {
      notifyUser(request.requester_id, {
        type: 'viewing_' + status,
        title: `Viewing request ${status}`,
        body: `Your viewing request for "${request.listing_title}" was ${status}`,
        relatedListingId: request.listing_id,
      }).catch(() => {});
    }
  },
};

function mapRow(row: ViewingRequestRow) {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    requesterPhone: row.requester_phone,
    proposedTime: row.proposed_time,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
  };
}
