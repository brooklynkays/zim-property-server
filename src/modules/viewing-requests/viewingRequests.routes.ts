import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { createViewingRequestSchema, updateViewingRequestStatusSchema } from './viewingRequests.schema';
import { viewingRequestsController } from './viewingRequests.controller';

const router = Router();

router.post(
  '/listings/:id/viewing-requests',
  verifyFirebaseToken,
  validate(createViewingRequestSchema),
  asyncHandler(viewingRequestsController.create),
);

router.get('/viewing-requests/mine', verifyFirebaseToken, asyncHandler(viewingRequestsController.mine));
router.get(
  '/viewing-requests/received',
  verifyFirebaseToken,
  asyncHandler(viewingRequestsController.received),
);

router.patch(
  '/viewing-requests/:id/status',
  verifyFirebaseToken,
  validate(updateViewingRequestStatusSchema),
  asyncHandler(viewingRequestsController.updateStatus),
);

export { router as viewingRequestsRouter };
