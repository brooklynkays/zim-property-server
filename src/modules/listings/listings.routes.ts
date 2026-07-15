import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { createListingLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createListingSchema,
  listingIdParamSchema,
  searchListingsSchema,
  updateListingSchema,
  updateListingStatusSchema,
} from './listings.schema';
import { listingsController } from './listings.controller';

const router = Router();

// Order matters: /listings/mine must be registered before /listings/:id
// or Express will try to parse "mine" as a UUID param and 400/404.
router.get('/listings/mine', verifyFirebaseToken, requireRole('owner', 'agent'), asyncHandler(listingsController.mine));

router.get('/listings', validate(searchListingsSchema), asyncHandler(listingsController.search));
router.get('/listings/:id', validate(listingIdParamSchema), asyncHandler(listingsController.detail));

router.post(
  '/listings',
  verifyFirebaseToken,
  requireRole('owner', 'agent'),
  createListingLimiter,
  validate(createListingSchema),
  asyncHandler(listingsController.create),
);

router.patch(
  '/listings/:id',
  verifyFirebaseToken,
  requireRole('owner', 'agent', 'admin'),
  validate(updateListingSchema),
  asyncHandler(listingsController.update),
);

router.patch(
  '/listings/:id/status',
  verifyFirebaseToken,
  requireRole('owner', 'agent', 'admin'),
  validate(updateListingStatusSchema),
  asyncHandler(listingsController.updateStatus),
);

router.delete(
  '/listings/:id',
  verifyFirebaseToken,
  requireRole('owner', 'agent', 'admin'),
  validate(listingIdParamSchema),
  asyncHandler(listingsController.remove),
);

router.post(
  '/listings/:id/images/signature',
  verifyFirebaseToken,
  requireRole('owner', 'agent'),
  validate(listingIdParamSchema),
  asyncHandler(listingsController.uploadSignature),
);

router.post(
  '/listings/:id/images',
  verifyFirebaseToken,
  requireRole('owner', 'agent'),
  validate(listingIdParamSchema),
  asyncHandler(listingsController.attachImages),
);

router.delete(
  '/listings/:id/images/:imageId',
  verifyFirebaseToken,
  requireRole('owner', 'agent'),
  asyncHandler(listingsController.removeImage),
);

export { router as listingsRouter };
