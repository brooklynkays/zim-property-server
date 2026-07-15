import { NextFunction, Request, Response } from 'express';
import { firebaseAuth } from '../config/firebase';
import { query } from '../config/db';
import { AppError } from '../lib/AppError';
import { logger } from '../lib/logger';

export interface AuthedUser {
  id: string;
  firebaseUid: string;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  role: 'buyer' | 'owner' | 'agent' | 'admin';
  isSuspended: boolean;
}

// Extend Express's Request type so req.user is typed everywhere downstream.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
      /** Set only by verifyFirebaseTokenRaw, for routes that run before a Postgres profile exists. */
      firebaseUidFromRawToken?: string;
    }
  }
}

/**
 * Verifies the Firebase ID token on every protected request, then loads the
 * matching Postgres profile and attaches it as req.user. Postgres — not the
 * Firebase token — is the source of truth for role and account status, so a
 * suspended user is blocked here even with a perfectly valid Firebase token.
 */
export async function verifyFirebaseToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw AppError.unauthorized('Missing or malformed Authorization header');
    }
    const idToken = header.slice('Bearer '.length);

    const decoded = await firebaseAuth.verifyIdToken(idToken);

    const rows = await query<{
      id: string;
      firebase_uid: string;
      full_name: string;
      email: string | null;
      phone_number: string;
      role: AuthedUser['role'];
      is_suspended: boolean;
    }>('SELECT id, firebase_uid, full_name, email, phone_number, role, is_suspended FROM users WHERE firebase_uid = $1', [
      decoded.uid,
    ]);

    const row = rows[0];
    if (!row) {
      // Token is valid but this user hasn't completed profile sync yet
      // (first-ever sign-in). Only POST /auth/sync should be reachable
      // in that state — everything else correctly 401s here.
      throw AppError.unauthorized('Account not found. Complete registration via /auth/sync first.');
    }

    if (row.is_suspended) {
      throw AppError.forbidden('This account has been suspended');
    }

    req.user = {
      id: row.id,
      firebaseUid: row.firebase_uid,
      fullName: row.full_name,
      email: row.email,
      phoneNumber: row.phone_number,
      role: row.role,
      isSuspended: row.is_suspended,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    logger.warn({ err }, 'Firebase token verification failed');
    next(AppError.unauthorized('Invalid or expired token'));
  }
}

/**
 * Like verifyFirebaseToken, but doesn't fail the request if no token is
 * present — used on routes like GET /listings that work for guests but
 * personalize slightly (e.g. isFavorited) when the user is logged in.
 */
export async function attachUserIfPresent(req: Request, res: Response, next: NextFunction) {
  if (!req.headers.authorization) return next();
  return verifyFirebaseToken(req, res, next);
}

/**
 * Verifies ONLY the Firebase token itself, without requiring a matching
 * Postgres row. Used exclusively by POST /auth/sync, since that route's
 * whole job is to create the Postgres row for a brand-new Firebase user.
 */
export async function verifyFirebaseTokenRaw(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw AppError.unauthorized('Missing or malformed Authorization header');
    }
    const idToken = header.slice('Bearer '.length);
    const decoded = await firebaseAuth.verifyIdToken(idToken);
    req.firebaseUidFromRawToken = decoded.uid;
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    logger.warn({ err }, 'Firebase token verification failed');
    next(AppError.unauthorized('Invalid or expired token'));
  }
}
