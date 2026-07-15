import { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/AppError';
import { AuthedUser } from './verifyFirebaseToken';

/**
 * Must run after verifyFirebaseToken. Restricts a route to one or more
 * roles, e.g. requireRole('owner', 'agent') for listing-creation routes.
 */
export function requireRole(...roles: AuthedUser['role'][]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(AppError.forbidden(`This action requires one of these roles: ${roles.join(', ')}`));
    }
    next();
  };
}

/**
 * For routes scoped to "my own resource" (e.g. editing a listing) — checks
 * ownership using a resolver function that fetches the owner_id for the
 * resource in the route, since ownership can't be known from req.user alone.
 * Admins always pass.
 */
export function requireOwnershipOrAdmin(getOwnerId: (req: Request) => Promise<string | null>) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(AppError.unauthorized());
    if (req.user.role === 'admin') return next();

    const ownerId = await getOwnerId(req);
    if (!ownerId) return next(AppError.notFound());
    if (ownerId !== req.user.id) return next(AppError.forbidden('You do not own this resource'));
    next();
  };
}
