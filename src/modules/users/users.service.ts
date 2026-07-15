import { firebaseAuth } from '../../config/firebase';
import { AppError } from '../../lib/AppError';
import { SyncUserInput, UpdateUserInput } from './users.schema';
import { UserRow, usersRepository } from './users.repository';

export const usersService = {
  /**
   * Called right after a successful Firebase sign-in on the client. Creates
   * the Postgres profile on first login, or simply returns the existing one
   * on subsequent calls (idempotent by design — the client calls this on
   * every app launch to keep local/server state in sync).
   */
  async syncFromFirebase(firebaseUid: string, input: SyncUserInput): Promise<UserRow> {
    const existing = await usersRepository.findByFirebaseUid(firebaseUid);
    if (existing) return existing;

    const decoded = await firebaseAuth.getUser(firebaseUid);

    return usersRepository.create({
      firebaseUid,
      fullName: input.fullName,
      email: decoded.email ?? null,
      phoneNumber: input.phoneNumber,
      role: input.role,
      agencyName: input.agencyName ?? null,
    });
  },

  async getById(id: string): Promise<UserRow> {
    const user = await usersRepository.findById(id);
    if (!user) throw AppError.notFound('User not found');
    return user;
  },

  async updateProfile(id: string, input: UpdateUserInput): Promise<UserRow> {
    const updated = await usersRepository.update(id, input);
    if (!updated) throw AppError.notFound('User not found');
    return updated;
  },

  async deleteAccount(id: string, firebaseUid: string): Promise<void> {
    // Delete the Postgres row first — if Firebase deletion fails after,
    // the user simply can't log in again (safe failure mode). Deleting
    // Firebase first and failing on Postgres would leave an orphaned,
    // un-loginable-but-still-visible profile (unsafe failure mode).
    await usersRepository.delete(id);
    await firebaseAuth.deleteUser(firebaseUid).catch(() => {
      // Already deleted or Firebase-side error — non-fatal, profile is gone.
    });
  },

  /** Shape returned to OTHER users viewing this person's public profile on a listing. */
  toPublicProfile(user: UserRow) {
    return {
      id: user.id,
      fullName: user.full_name,
      avatarUrl: user.avatar_url,
      agencyName: user.agency_name,
      role: user.role,
      isVerified: user.is_verified,
    };
  },

  /** Full shape returned to the user themselves. */
  toOwnProfile(user: UserRow) {
    return {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phoneNumber: user.phone_number,
      role: user.role,
      avatarUrl: user.avatar_url,
      agencyName: user.agency_name,
      isVerified: user.is_verified,
      createdAt: user.created_at,
    };
  },
};
