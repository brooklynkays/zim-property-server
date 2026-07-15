import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../lib/apiResponse';
import { viewingRequestsService } from './viewingRequests.service';

export const viewingRequestsController = {
  async create(req: Request, res: Response) {
    const request = await viewingRequestsService.create(
      req.params.id as string,
      req.user!.id,
      req.body.proposedTime,
      req.body.note,
    );
    sendCreated(res, request);
  },

  async mine(req: Request, res: Response) {
    const requests = await viewingRequestsService.listMine(req.user!.id);
    sendSuccess(res, requests);
  },

  async received(req: Request, res: Response) {
    const requests = await viewingRequestsService.listReceived(req.user!.id);
    sendSuccess(res, requests);
  },

  async updateStatus(req: Request, res: Response) {
    await viewingRequestsService.updateStatus(req.params.id as string, req.user!.id, req.user!.role, req.body.status);
    sendSuccess(res, { status: req.body.status });
  },
};
