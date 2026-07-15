import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { createSavedSearchSchema, savedSearchIdParamSchema } from './savedSearches.schema';
import { savedSearchesController } from './savedSearches.controller';

const router = Router();

router.post(
  '/saved-searches',
  verifyFirebaseToken,
  validate(createSavedSearchSchema),
  asyncHandler(savedSearchesController.create),
);
router.get('/saved-searches', verifyFirebaseToken, asyncHandler(savedSearchesController.list));
router.delete(
  '/saved-searches/:id',
  verifyFirebaseToken,
  validate(savedSearchIdParamSchema),
  asyncHandler(savedSearchesController.remove),
);

export { router as savedSearchesRouter };
