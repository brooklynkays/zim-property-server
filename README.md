# Zimbabwe Property Marketplace — API

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — a Postgres instance with the `postgis` extension available (Supabase, Neon, or RDS all support this; local Postgres.app on macOS needs `postgis` installed separately)
   - `FIREBASE_SERVICE_ACCOUNT_JSON` — from Firebase Console → Project Settings → Service Accounts → Generate new private key. Paste the full JSON as a single-line env value.
   - `CLOUDINARY_*` — from your Cloudinary dashboard
3. Run the migration: `psql $DATABASE_URL -f migrations/1700000000000_init.sql`
4. `npm run dev` — starts on `http://localhost:4000`, health check at `/health`

## What's built (Stage 5 + 6)

- Config layer: env validation, Postgres pool, Firebase Admin, Cloudinary
- Middleware: Firebase token verification, role-based access, zod validation, rate limiting, centralized error handling
- **Users module**: registration sync, profile get/update/delete, public profile
- **Listings module**: full CRUD, search/filter with PostGIS radius search, image upload via signed Cloudinary uploads, owner dashboard listing
- **Favorites module**: add/remove/list, with transactionally-consistent favorite_count
- **Viewing requests module**: buyer requests a viewing, owner confirms/declines, buyer/owner can cancel
- **Reports module**: report a listing, admin moderation queue, auto-suspend after 5 pending reports on the same listing
- **Saved searches module**: create/list/delete, feeds the matchSavedSearches job
- **Notifications module**: in-app notification list + read/unread, shared `notifyUser()` helper (writes DB row, best-effort sends FCM push)
- **Admin module**: user list/suspend, platform stats
- **Jobs**: daily cron to auto-expire stale listings past their 90-day `expires_at`; event-driven saved-search matching fired when a listing goes live (first image upload)

## What's next (Stage 7)

The React Native mobile app, screen by screen, wired to this API — starting with the navigation shell, auth screens, and the search/home screen.

## A note on architecture choices

The Stage 4 doc mentioned Kysely as the query builder. Building this out, I used **plain parameterized `pg` queries** instead — for a schema this size, hand-written SQL in the repository layer is just as safe (every value is parameterized, never interpolated) and easier to read/debug than learning Kysely's query-builder API on top of PostGIS-specific SQL functions like `ST_DWithin` and `ST_MakePoint`, which don't have first-class Kysely helpers anyway. If the schema grows much larger and you want compile-time query type-checking, Kysely (or Prisma) is a reasonable later migration — the repository layer is isolated specifically so that swap wouldn't touch services or controllers.
