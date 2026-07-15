import { Response } from 'express';

interface Meta {
  page?: number;
  limit?: number;
  total?: number;
  hasMore?: boolean;
  [key: string]: unknown;
}

/**
 * Every successful response goes through here so the mobile client can
 * always assume the same envelope shape: { data, meta }.
 */
export function sendSuccess<T>(res: Response, data: T, meta?: Meta, statusCode = 200) {
  return res.status(statusCode).json({ data, meta: meta ?? null });
}

export function sendCreated<T>(res: Response, data: T) {
  return sendSuccess(res, data, undefined, 201);
}

export function sendNoContent(res: Response) {
  return res.status(204).send();
}
