import { AppError } from '../../lib/AppError';
import { listingsRepository } from '../listings/listings.repository';
import { mapSummary } from '../listings/listings.service';
import { favoritesRepository } from './favorites.repository';

export const favoritesService = {
  async list(userId: string) {
    const rows = await favoritesRepository.listByUser(userId);
    return rows.map(mapSummary);
  },

  async add(userId: string, listingId: string) {
    const listing = await listingsRepository.findById(listingId);
    if (!listing) throw AppError.notFound('Listing not found');
    await favoritesRepository.add(userId, listingId);
  },

  async remove(userId: string, listingId: string) {
    await favoritesRepository.remove(userId, listingId);
  },
};
