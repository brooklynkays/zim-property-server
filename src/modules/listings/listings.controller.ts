import { Request, Response } from 'express';
import { sendCreated, sendNoContent, sendSuccess } from '../../lib/apiResponse';
import { AppError } from '../../lib/AppError';
import { listingsService } from './listings.service';

export const listingsController = {
  async search(req: Request, res: Response) {
    const result = await listingsService.search(req.query as any);
    sendSuccess(res, result.listings, result.meta);
  },

  async detail(req: Request, res: Response) {
    const listing = await listingsService.getDetail(req.params.id as string, { trackView: true });
    sendSuccess(res, listing);
  },

  async create(req: Request, res: Response) {
    const listing = await listingsService.create(req.user!.id, req.body);
    sendCreated(res, listing);
  },

  async update(req: Request, res: Response) {
    const listing = await listingsService.update(req.params.id as string, req.user!.id, req.user!.role, req.body);
    sendSuccess(res, listing);
  },

  async updateStatus(req: Request, res: Response) {
    await listingsService.updateStatus(req.params.id as string, req.user!.id, req.user!.role, req.body.status);
    sendSuccess(res, { status: req.body.status });
  },

  async remove(req: Request, res: Response) {
    await listingsService.delete(req.params.id as string, req.user!.id, req.user!.role);
    sendNoContent(res);
  },

  async mine(req: Request, res: Response) {
    const listings = await listingsService.getMine(req.user!.id);
    sendSuccess(res, listings);
  },

  async uploadSignature(req: Request, res: Response) {
    const signature = await listingsService.getUploadSignature(req.params.id as string, req.user!.id, req.user!.role);
    sendSuccess(res, signature);
  },

  async attachImages(req: Request, res: Response) {
    const uploads = req.body.uploads;
    if (!Array.isArray(uploads) || uploads.length === 0) {
      throw AppError.badRequest('uploads must be a non-empty array of { publicId, secureUrl }');
    }
    const images = await listingsService.attachImages(req.params.id as string, req.user!.id, req.user!.role, uploads);
    sendCreated(res, images);
  },

  async removeImage(req: Request, res: Response) {
    await listingsService.removeImage(req.params.id as string, req.params.imageId as string, req.user!.id, req.user!.role);
    sendNoContent(res);
  },
};
