import { Request, Response } from 'express';
import { sendSuccess } from '../../lib/apiResponse';
import { AppError } from '../../lib/AppError';
import { usersService } from './users.service';

export const usersController = {
  async sync(req: Request, res: Response) {
    // At this point verifyFirebaseToken has NOT run (user doesn't exist in
    // Postgres yet on first call), so we verify the token inline here and
    // pull the uid straight from it instead of req.user.
    const firebaseUid = req.firebaseUidFromRawToken;
    if (!firebaseUid) throw AppError.unauthorized();

    const user = await usersService.syncFromFirebase(firebaseUid, req.body);
    sendSuccess(res, usersService.toOwnProfile(user));
  },

  async me(req: Request, res: Response) {
    const user = await usersService.getById(req.user!.id);
    sendSuccess(res, usersService.toOwnProfile(user));
  },

  async updateMe(req: Request, res: Response) {
    const updated = await usersService.updateProfile(req.user!.id, req.body);
    sendSuccess(res, usersService.toOwnProfile(updated));
  },

  async deleteMe(req: Request, res: Response) {
    await usersService.deleteAccount(req.user!.id, req.user!.firebaseUid);
    res.status(204).send();
  },

  async publicProfile(req: Request, res: Response) {
    const user = await usersService.getById(req.params.id as string);
    sendSuccess(res, usersService.toPublicProfile(user));
  },
};
