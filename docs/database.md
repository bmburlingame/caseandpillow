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

Seeded dataset is the Faire first-buy catalog (idempotent; legacy demo SKUs are deactivated):
- **4 Seasons**: `spring`, `summer`, `fall`, `winter` with editorial palettes and shipment windows.
- **Inserts**: `GD18` (18\" feather 95/5, stock 10, $32), `DL18` (18\" down-alt, stock 10, $28), `INS-24X24` (placeholder OOS for VHC 24×24).
- **In-stock covers**: basketweave `MZY02230-*-M` (6 colors × stock 3 @ $42), plush daisy/palm/rabbit `MZY02226-*` (stock 3 @ $44), embroidered floral `MZY02225-Color_0{2,3,4}-M` (stock 3 @ $46). All ~17.7\" covers fit **18\" inserts only**.
- **OOS covers** (listed, stock 0): `85100` (24×24 → `INS-24X24` only), `PC-LAY-D08-18x18`, `PC-LAY-D06-18X18`, `CWMM7705-TYPE1-Single-pillowcase`, `TPC3-BRN`.
- **1 Quarterly Subscription Plan** (`seasonal-cover-club`) with tiers for `GD18` and `DL18` × 1 / 2 / 4 covers per quarter.

After deploying to Render, reseed from the service shell:

```bash
node scripts/seed.mjs
```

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
