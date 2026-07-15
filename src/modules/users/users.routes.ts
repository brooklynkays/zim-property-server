import { Router } from 'express';
import { verifyFirebaseToken, verifyFirebaseTokenRaw } from '../../middleware/verifyFirebaseToken';
import { validate } from '../../middleware/validate';
import { syncUserSchema, updateUserSchema, userIdParamSchema } from './users.schema';
import { usersController } from './users.controller';
import { asyncHandler } from '../../lib/asyncHandler';

const router = Router();

router.post('/auth/sync', verifyFirebaseTokenRaw, validate(syncUserSchema), asyncHandler(usersController.sync));

router.get('/users/me', verifyFirebaseToken, asyncHandler(usersController.me));
router.patch('/users/me', verifyFirebaseToken, validate(updateUserSchema), asyncHandler(usersController.updateMe));
router.delete('/users/me', verifyFirebaseToken, asyncHandler(usersController.deleteMe));

router.get('/users/:id/public', validate(userIdParamSchema), asyncHandler(usersController.publicProfile));

export { router as usersRouter };
