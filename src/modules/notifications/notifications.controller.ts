import { Request, Response } from 'express';
import { sendSuccess } from '../../lib/apiResponse';
import { notificationsService } from './notifications.service';

export const notificationsController = {
  async list(req: Request, res: Response) {
    const notifications = await notificationsService.list(req.user!.id);
    sendSuccess(res, notifications);
  },

  async markRead(req: Request, res: Response) {
    await notificationsService.markRead(req.params.id as string, req.user!.id);
    sendSuccess(res, { read: true });
  },

  async markAllRead(req: Request, res: Response) {
    await notificationsService.markAllRead(req.user!.id);
    sendSuccess(res, { read: true });
  },
};
