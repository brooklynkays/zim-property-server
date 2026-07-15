-- Initial schema for Zimbabwe Property Marketplace
-- Run with: psql $DATABASE_URL -f migrations/1700000000000_init.sql
-- (or wire into node-pg-migrate for up/down migration tracking in Stage 5+)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

CREATE TYPE user_role AS ENUM ('buyer', 'owner', 'agent', 'admin');
CREATE TYPE property_type AS ENUM (
  'house', 'apartment', 'student_accommodation',
  'commercial_shop', 'office', 'industrial', 'land'
);
CREATE TYPE listing_type AS ENUM ('rent', 'sale');
CREATE TYPE listing_status AS ENUM ('active', 'rented', 'sold', 'suspended', 'draft');
CREATE TYPE currency_type AS ENUM ('USD', 'ZWL');
CREATE TYPE report_status AS ENUM ('pending', 'reviewed', 'dismissed', 'action_taken');
CREATE TYPE viewing_status AS ENUM ('requested', 'confirmed', 'declined', 'completed', 'cancelled');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  firebase_uid VARCHAR(128) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE,
  phone_number VARCHAR(20) UNIQUE NOT NULL,
  role user_role NOT NULL DEFAULT 'buyer',
  avatar_url TEXT,
  agency_name VARCHAR(150),
  is_verified BOOLEAN DEFAULT FALSE,
  is_suspended BOOLEAN DEFAULT FALSE,
  fcm_token TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_users_firebase_uid ON users(firebase_uid);
CREATE INDEX idx_users_role ON users(role);

CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  property_type property_type NOT NULL,
  listing_type listing_type NOT NULL,
  status listing_status NOT NULL DEFAULT 'active',
  price NUMERIC(14, 2) NOT NULL,
  currency currency_type NOT NULL DEFAULT 'USD',
  price_negotiable BOOLEAN DEFAULT FALSE,
  bedrooms SMALLINT,
  bathrooms SMALLINT,
  size_sqm NUMERIC(10, 2),
  city VARCHAR(80) NOT NULL,
  suburb VARCHAR(100) NOT NULL,
  landmark VARCHAR(150),
  address_line TEXT,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  view_count INT DEFAULT 0,
  favorite_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ
);
CREATE INDEX idx_listings_city_suburb ON listings(city, suburb);
CREATE INDEX idx_listings_type_status ON listings(property_type, listing_type, status);
CREATE INDEX idx_listings_price ON listings(price);
CREATE INDEX idx_listings_owner ON listings(owner_id);
CREATE INDEX idx_listings_location ON listings USING GIST(location);
CREATE INDEX idx_listings_created_at ON listings(created_at DESC);

CREATE TABLE listing_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  cloudinary_public_id VARCHAR(255) NOT NULL,
  url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  display_order SMALLINT DEFAULT 0,
  is_cover BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_listing_images_listing ON listing_images(listing_id);

CREATE TABLE amenities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) UNIQUE NOT NULL,
  icon_name VARCHAR(60)
);

CREATE TABLE listing_amenities (
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  amenity_id INT NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (listing_id, amenity_id)
);

CREATE TABLE favorites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);
CREATE INDEX idx_favorites_user ON favorites(user_id);

CREATE TABLE viewing_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  proposed_time TIMESTAMPTZ NOT NULL,
  status viewing_status NOT NULL DEFAULT 'requested',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_viewing_requests_listing ON viewing_requests(listing_id);
CREATE INDEX idx_viewing_requests_requester ON viewing_requests(requester_id);

CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason VARCHAR(80) NOT NULL,
  note TEXT,
  status report_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX idx_reports_listing ON reports(listing_id);
CREATE INDEX idx_reports_status ON reports(status);

CREATE TABLE saved_searches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city VARCHAR(80),
  suburb VARCHAR(100),
  property_type property_type,
  listing_type listing_type,
  min_price NUMERIC(14,2),
  max_price NUMERIC(14,2),
  min_bedrooms SMALLINT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_saved_searches_user ON saved_searches(user_id);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL,
  title VARCHAR(150) NOT NULL,
  body TEXT NOT NULL,
  related_listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);

-- Starter amenities
INSERT INTO amenities (name, icon_name) VALUES
  ('Borehole', 'droplet'), ('Solar power', 'sun'), ('Electric fence', 'shield'),
  ('Security guard', 'shield-check'), ('Parking', 'car'), ('Wi-Fi', 'wifi'),
  ('Furnished', 'sofa'), ('Garden', 'tree'), ('Swimming pool', 'waves'),
  ('DSTV ready', 'tv'), ('Servant quarters', 'home'), ('Gated community', 'lock');
