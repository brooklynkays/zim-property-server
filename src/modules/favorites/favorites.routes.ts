import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { listingIdParamSchema } from './favorites.schema';
import { favoritesController } from './favorites.controller';

const router = Router();

router.get('/favorites', verifyFirebaseToken, asyncHandler(favoritesController.list));
router.post(
  '/favorites/:listingId',
  verifyFirebaseToken,
  validate(listingIdParamSchema),
  asyncHandler(favoritesController.add),
);
router.delete(
  '/favorites/:listingId',
  verifyFirebaseToken,
  validate(listingIdParamSchema),
  asyncHandler(favoritesController.remove),
);

export { router as favoritesRouter };
