# Case & Pillow — Database & Backend Operations Guide

PostgreSQL is the single source of truth for the Case & Pillow catalog, explicit cover-to-insert fit rules, seasonal collections, quarterly subscription plans, demo orders, subscriptions, and protected admin authentication.

## 1. Local PostgreSQL Setup

### Option A: Homebrew PostgreSQL (macOS)

```bash
brew install postgresql@16
brew services start postgresql@16
createdb caseandpillow
```

### Option B: Docker

```bash
docker run --name caseandpillow-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=caseandpillow \
  -p 5432:5432 \
  -d postgres:16-alpine
```

## 2. Environment Configuration

Copy `.env.example` to `.env.local` (or `.env`) and update `DATABASE_URL` and `ADMIN_SESSION_SECRET`:

```bash
cp .env.example .env.local
```

Key environment variables:

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (e.g., `postgres://postgres:postgres@localhost:5432/caseandpillow`). |
| `DATABASE_SSL` | Optional override (`true` / `false`). SSL is automatically enabled when `DATABASE_URL` includes `sslmode=require`, `PGSSLMODE=require`, or when `NODE_ENV=production` (for Amazon RDS). |
| `ADMIN_SESSION_SECRET` | Random 32+ byte secret used to HMAC-hash admin session tokens stored in `admin_sessions`. |
| `PAYMENT_PROVIDER` | Defaults to `demo` (`DemoPaymentGateway`). Decoupled via the `PaymentGateway` interface so production providers (e.g., Stripe) can be plugged in without changing checkout logic. |

## 3. Running Versioned Migrations

Migrations live in `db/migrations/` and are tracked transactionally in the `schema_migrations` table. The runner (`scripts/migrate.mjs`) is plain Node ESM using only `pg` and Node built-ins so it executes identically locally and inside production ECS Fargate containers (`node scripts/migrate.mjs`).

```bash
npm run db:migrate
```

## 4. Seeding the Catalog (Idempotent)

```bash
npm run db:seed
```

`scripts/seed.mjs` is fully **idempotent** (`ON CONFLICT ... DO UPDATE` on deterministic slugs, SKUs, and unique composite keys). Running `npm run db:seed` multiple times will never duplicate rows or fail.

Seeded dataset includes:
- **4 Seasons**: `spring`, `summer`, `fall`, `winter` with editorial palettes and shipment windows.
- **3 Foundation Insert Sizes**: `INS-18X18` (`18" × 18"`), `INS-20X20` (`20" × 20"`), `INS-14X22` (`14" × 22" Lumbar`).
- **12 Interchangeable Cover Styles (19 Variants)** across all 4 seasons, including a live sold-out variant (`COV-TERRA-18-LTD`, stock `0`) and explicit compatibility rows in `variant_fit_rules`.
- **1 Quarterly Subscription Plan** (`seasonal-cover-club`) with 9 pricing tiers (3 insert sizes × 1 / 2 / 4 covers per quarter).

## 5. Creating an Admin Account

Admin accounts are stored in `admin_users` using `crypto.scryptSync` with per-user random salts. No hardcoded default admin password is shipped.

```bash
npm run db:create-admin -- \
  --email admin@caseandpillow.com \
  --password "replace-with-a-strong-password" \
  --name "Catalog Admin"
```

You can also pass `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` via environment variables (useful for one-off ECS tasks). Re-running the command for an existing email safely rotates the password.

Then sign in at `/admin`.

## 6. Schema & Fit Rules Architecture

- **Explicit Fit Compatibility (`variant_fit_rules`)**: Every cover-to-insert relationship is modeled explicitly as `(cover_variant_id, insert_variant_id)`. All `/api/catalog/covers?insertVariantId=...` queries, `/api/cart/validate` checks, and `/api/checkout` transactions verify compatibility directly against `variant_fit_rules` rather than matching size strings.
- **Authoritative Server-Side Checkout**: `POST /api/checkout` runs inside a PostgreSQL transaction with `SELECT ... FOR UPDATE` inventory locking, re-validates prices, stock, and fit rules from the database, enforces idempotency via `orders.idempotency_key`, decrements stock, and creates recurring `subscriptions` rows atomically.
- **Health Check**: `GET /api/health` executes `SELECT 1` against PostgreSQL and returns HTTP `200` when connected or `503` when degraded.
