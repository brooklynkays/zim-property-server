import { Request, Response } from 'express';
import { sendCreated, sendNoContent, sendSuccess } from '../../lib/apiResponse';
import { favoritesService } from './favorites.service';

export const favoritesController = {
  async list(req: Request, res: Response) {
    const favorites = await favoritesService.list(req.user!.id);
    sendSuccess(res, favorites);
  },

  async add(req: Request, res: Response) {
    await favoritesService.add(req.user!.id, req.params.listingId as string);
    sendCreated(res, { favorited: true });
  },

  async remove(req: Request, res: Response) {
    await favoritesService.remove(req.user!.id, req.params.listingId as string);
    sendNoContent(res);
  },
};
