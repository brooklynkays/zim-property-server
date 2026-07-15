import { Request, Response } from 'express';
import { sendSuccess } from '../../lib/apiResponse';
import { adminRepository } from './admin.repository';

export const adminController = {
  async listUsers(req: Request, res: Response) {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 20), 50);
    const users = await adminRepository.listUsers(limit, (page - 1) * limit);
    sendSuccess(res, users, { page, limit });
  },

  async suspendUser(req: Request, res: Response) {
    await adminRepository.setUserSuspended(req.params.id as string, req.body.suspended);
    sendSuccess(res, { suspended: req.body.suspended });
  },

  async stats(_req: Request, res: Response) {
    const stats = await adminRepository.platformStats();
    sendSuccess(res, stats);
  },
};
