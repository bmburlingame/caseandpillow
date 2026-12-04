-- Case & Pillow — Initial PostgreSQL Schema
-- Single source of truth for inserts, interchangeable covers, explicit fit rules,
-- seasonal collections, quarterly subscriptions, demo orders, and admin auth.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Seasons
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug IN ('spring', 'summer', 'fall', 'winter')),
  name TEXT NOT NULL,
  headline TEXT NOT NULL,
  description TEXT NOT NULL,
  shipment_window_label TEXT NOT NULL,
  hero_image_url TEXT NOT NULL,
  palette_hexes TEXT[] NOT NULL DEFAULT '{}',
  display_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Products (inserts & covers)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('insert', 'cover')),
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  season_slug TEXT NULL REFERENCES seasons(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  material TEXT NOT NULL DEFAULT '',
  closure_type TEXT NULL,
  care_instructions TEXT NOT NULL DEFAULT '',
  fill_material TEXT NULL,
  room_image_url TEXT NOT NULL DEFAULT '',
  fabric_image_url TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_kind_active ON products (kind, is_active);
CREATE INDEX IF NOT EXISTS idx_products_season_slug ON products (season_slug);

-- ---------------------------------------------------------------------------
-- 3. Product Variants
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NULL UNIQUE,
  name TEXT NOT NULL,
  size_label TEXT NULL,
  width_inches NUMERIC(5, 2) NULL,
  height_inches NUMERIC(5, 2) NULL,
  shape TEXT NULL CHECK (shape IS NULL OR shape IN ('square', 'lumbar')),
  color_name TEXT NULL,
  color_hex TEXT NULL,
  material TEXT NOT NULL DEFAULT '',
  fill_material TEXT NULL,
  description TEXT NULL,
  care_instructions TEXT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT NOT NULL DEFAULT '',
  fabric_closeup_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_active ON product_variants (is_active);

-- ---------------------------------------------------------------------------
-- 4. Explicit Cover-to-Insert Fit Rules
--    All fit compatibility queries and server-side validations MUST use this
--    table explicitly rather than string matching on size labels.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS variant_fit_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cover_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  insert_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  fit_note TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cover_variant_id, insert_variant_id)
);

CREATE INDEX IF NOT EXISTS idx_variant_fit_rules_cover ON variant_fit_rules (cover_variant_id);
CREATE INDEX IF NOT EXISTS idx_variant_fit_rules_insert ON variant_fit_rules (insert_variant_id);

-- ---------------------------------------------------------------------------
-- 5. Subscription Plans & Tiers
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  billing_interval_months INTEGER NOT NULL DEFAULT 3 CHECK (billing_interval_months = 3),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  first_shipment_window TEXT NOT NULL,
  next_billing_date TIMESTAMPTZ NOT NULL,
  allowed_covers_per_shipment INTEGER[] NOT NULL DEFAULT '{1,2,4}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_plan_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
  insert_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  covers_per_shipment INTEGER NOT NULL CHECK (covers_per_shipment > 0),
  price_cents_per_quarter INTEGER NOT NULL CHECK (price_cents_per_quarter >= 0),
  savings_percent INTEGER NOT NULL DEFAULT 0 CHECK (savings_percent >= 0 AND savings_percent <= 100),
  UNIQUE (plan_id, insert_variant_id, covers_per_shipment)
);

CREATE INDEX IF NOT EXISTS idx_subscription_plan_tiers_plan ON subscription_plan_tiers (plan_id);

-- ---------------------------------------------------------------------------
-- 6. Orders, Order Items & Subscriptions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed')),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  payment_provider TEXT NOT NULL DEFAULT 'demo',
  payment_reference TEXT NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  shipping_address_json JSONB NOT NULL,
  one_time_subtotal_cents INTEGER NOT NULL CHECK (one_time_subtotal_cents >= 0),
  subscription_due_today_cents INTEGER NOT NULL CHECK (subscription_due_today_cents >= 0),
  due_today_cents INTEGER NOT NULL CHECK (due_today_cents >= 0),
  recurring_quarterly_cents INTEGER NOT NULL CHECK (recurring_quarterly_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders (LOWER(customer_email));

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_number TEXT NOT NULL UNIQUE,
  order_id UUID NULL REFERENCES orders(id) ON DELETE SET NULL,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  insert_variant_id UUID NOT NULL REFERENCES product_variants(id),
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  covers_per_shipment INTEGER NOT NULL CHECK (covers_per_shipment > 0),
  price_cents_per_quarter INTEGER NOT NULL CHECK (price_cents_per_quarter >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'canceled')),
  next_shipment_window TEXT NOT NULL,
  next_billing_date TIMESTAMPTZ NOT NULL,
  skipped_shipment_count INTEGER NOT NULL DEFAULT 0 CHECK (skipped_shipment_count >= 0),
  last_action_note TEXT NULL,
  payment_provider TEXT NOT NULL DEFAULT 'demo',
  external_subscription_id TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_order_id ON subscriptions (order_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer_email ON subscriptions (LOWER(customer_email));
CREATE INDEX IF NOT EXISTS idx_subscriptions_created_at ON subscriptions (created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  line_type TEXT NOT NULL CHECK (line_type IN ('insert', 'cover', 'subscription')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0),
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  variant_id UUID NULL REFERENCES product_variants(id) ON DELETE SET NULL,
  subscription_id UUID NULL REFERENCES subscriptions(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

-- ---------------------------------------------------------------------------
-- 7. Admin Users & Sessions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions (expires_at);
