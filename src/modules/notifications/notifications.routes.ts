import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { notificationIdParamSchema } from './notifications.schema';
import { notificationsController } from './notifications.controller';

const router = Router();

router.get('/notifications', verifyFirebaseToken, asyncHandler(notificationsController.list));
router.patch(
  '/notifications/:id/read',
  verifyFirebaseToken,
  validate(notificationIdParamSchema),
  asyncHandler(notificationsController.markRead),
);
router.patch('/notifications/read-all', verifyFirebaseToken, asyncHandler(notificationsController.markAllRead));

export { router as notificationsRouter };
