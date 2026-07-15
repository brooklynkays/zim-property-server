import { savedSearchesRepository } from '../modules/saved-searches/savedSearches.repository';
import { notifyUser } from '../modules/notifications/notifications.service';
import { logger } from '../lib/logger';
import { ListingDetailRow } from '../modules/listings/listings.repository';

/**
 * Called (fire-and-forget) right after a listing is published. Deliberately
 * event-driven rather than a polling cron: a saved-search match is only
 * useful if the notification arrives close to when the listing goes live —
 * a batch job that runs hourly would mean stale "new listing" alerts.
 */
export async function matchSavedSearchesForListing(listing: ListingDetailRow): Promise<void> {
  try {
    const matches = await savedSearchesRepository.findMatchingListing({
      city: listing.city,
      suburb: listing.suburb,
      property_type: listing.property_type,
      listing_type: listing.listing_type,
      price: listing.price,
      bedrooms: listing.bedrooms,
    });

    await Promise.allSettled(
      matches
        .filter((match) => match.user_id !== listing.owner_id) // never notify someone about their own listing
        .map((match) =>
          notifyUser(match.user_id, {
            type: 'new_listing_match',
            title: 'New listing matches your search',
            body: listing.title,
            relatedListingId: listing.id,
          }),
        ),
    );
  } catch (err) {
    logger.error({ err, listingId: listing.id }, 'matchSavedSearchesForListing failed');
  }
}
