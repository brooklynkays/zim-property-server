import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { AppError } from '../lib/AppError';

/**
 * Every module schema (e.g. createListingSchema) is a single ZodObject
 * shaped like { body?, query?, params? } — only the parts relevant to that
 * route are included. This validates the combined { body, query, params }
 * view of the request in one parse call and writes the parsed (type-coerced)
 * result back onto req, so controllers always receive clean, typed data.
 */
export function validate(schema: AnyZodObject) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse({ body: req.body, query: req.query, params: req.params });
      if ('body' in parsed) req.body = parsed.body;
      if ('query' in parsed) req.query = parsed.query as any;
      if ('params' in parsed) req.params = parsed.params as any;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(AppError.badRequest('Validation failed', err.flatten().fieldErrors));
      }
      next(err);
    }
  };
}
