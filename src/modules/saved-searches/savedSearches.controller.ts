import { Request, Response } from 'express';
import { sendCreated, sendNoContent, sendSuccess } from '../../lib/apiResponse';
import { savedSearchesService } from './savedSearches.service';

export const savedSearchesController = {
  async create(req: Request, res: Response) {
    const savedSearch = await savedSearchesService.create(req.user!.id, req.body);
    sendCreated(res, savedSearch);
  },

  async list(req: Request, res: Response) {
    const savedSearches = await savedSearchesService.list(req.user!.id);
    sendSuccess(res, savedSearches);
  },

  async remove(req: Request, res: Response) {
    await savedSearchesService.delete(req.params.id as string, req.user!.id);
    sendNoContent(res);
  },
};
