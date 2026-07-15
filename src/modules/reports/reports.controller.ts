import { Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../lib/apiResponse';
import { reportsService } from './reports.service';

export const reportsController = {
  async create(req: Request, res: Response) {
    const report = await reportsService.create(req.params.id as string, req.user!.id, req.body.reason, req.body.note);
    sendCreated(res, report);
  },

  async list(req: Request, res: Response) {
    const { status, page, limit } = req.query as any;
    const result = await reportsService.list(status, page, limit);
    sendSuccess(res, result.reports, result.meta);
  },

  async updateStatus(req: Request, res: Response) {
    await reportsService.updateStatus(req.params.id as string, req.body.status);
    sendSuccess(res, { status: req.body.status });
  },
};
