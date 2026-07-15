import admin from 'firebase-admin';
import { env } from './env';

/**
 * FIREBASE_SERVICE_ACCOUNT_JSON holds the full service account JSON as a
 * string (paste it directly into the env var — Render/Railway/Fly all
 * support multi-line or escaped env values). Never commit the raw JSON file.
 */
function parseServiceAccount() {
  try {
    return JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) as admin.ServiceAccount;
  } catch (err) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Check your .env file.');
  }
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(parseServiceAccount()),
  });
}

export const firebaseAuth = admin.auth();
export const firebaseMessaging = admin.messaging();
