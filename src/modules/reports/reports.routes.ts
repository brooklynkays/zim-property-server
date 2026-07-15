import { Router } from 'express';
import { verifyFirebaseToken } from '../../middleware/verifyFirebaseToken';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { reportLimiter } from '../../middleware/rateLimit';
import { asyncHandler } from '../../lib/asyncHandler';
import { createReportSchema, listReportsQuerySchema, updateReportSchema } from './reports.schema';
import { reportsController } from './reports.controller';

const router = Router();

router.post(
  '/listings/:id/reports',
  verifyFirebaseToken,
  reportLimiter,
  validate(createReportSchema),
  asyncHandler(reportsController.create),
);

router.get(
  '/admin/reports',
  verifyFirebaseToken,
  requireRole('admin'),
  validate(listReportsQuerySchema),
  asyncHandler(reportsController.list),
);

router.patch(
  '/admin/reports/:id',
  verifyFirebaseToken,
  requireRole('admin'),
  validate(updateReportSchema),
  asyncHandler(reportsController.updateStatus),
);

export { router as reportsRouter };
