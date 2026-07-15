import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { suspendUserSchema } from './admin.schema';
import { adminController } from './admin.controller';

const router = Router();

router.use(verifyFirebaseToken, requireRole('admin'));

router.get('/admin/users', asyncHandler(adminController.listUsers));
router.patch('/admin/users/:id/suspend', validate(suspendUserSchema), asyncHandler(adminController.suspendUser));
router.get('/admin/stats', asyncHandler(adminController.stats));

export { router as adminRouter };
