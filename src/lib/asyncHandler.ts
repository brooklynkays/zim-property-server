import { NextFunction, Request, Response } from 'express';

/**
 * Wraps async controller functions so any rejected promise (thrown AppError,
 * DB error, etc.) is forwarded to Express's error-handling middleware
 * instead of crashing the process or hanging the request.
 */
export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
