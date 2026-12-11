# Case & Pillow

**Buy the insert once. Change the cover with the season.**

Case & Pillow is a full-stack editorial e-commerce storefront for heirloom decorative throw pillow inserts, rule-matched interchangeable seasonal covers, and a Quarterly Cover Club subscription — backed by PostgreSQL with one-click Render Blueprint deployment (`render.yaml`) and an optional AWS ECS Fargate + RDS + CloudFront Terraform stack (`infra/`).

---

## Architecture Overview

- **Frontend & SSR (`Next.js 15` App Router, TypeScript, Tailwind CSS)**
  - Editorial storefront with real room & macro fabric weave photography (`/`, `/starter-set`, `/covers`, `/covers/[slug]`, `/subscriptions`, `/subscriptions/manage`, `/cart`, `/checkout`, `/orders/[orderNumber]`)
  - Interactive Starter-Set Builder that validates cover-to-insert fit live, flags incompatible covers when insert sizes change, offers one-click compatible replacement, and adds inserts and covers as separate bag lines
  - Combined cart & Demo Checkout supporting one-time purchases and quarterly recurring subscriptions with transparent **Due today** vs **Recurring every quarter** totals (no real payment credentials collected; payment processing is decoupled behind `PaymentGateway` / `DemoPaymentGateway`)
  - Protected Catalog & Operations Admin (`/admin`) with session-cookie authentication
- **Backend & Database (`PostgreSQL 16`, `pg`, `zod`)**
  - Authoritative server-side catalog, inventory locking (`SELECT ... FOR UPDATE`), pricing, idempotent checkout (`orders.idempotency_key`), and explicit cover-to-insert fit compatibility (`variant_fit_rules`)
  - Versioned SQL migrations (`db/migrations/`), explicit opt-in idempotent seeding (`scripts/seed.mjs`), and admin account provisioning (`scripts/create-admin.mjs`)
  - Health endpoint (`GET /api/health`) verifying live PostgreSQL connectivity
- **Cloud Deployment (`render.yaml` + multi-stage `Dockerfile`, plus optional `infra/` AWS Terraform)**
  - Multi-stage non-root `node:22-alpine` standalone `Dockerfile` used for both web serving (`node server.js`) and database CLI tasks (`migrate`, `seed`, `create-admin`)
  - **Render Blueprint (`render.yaml`)**: Managed PostgreSQL 16 + Docker web service with automatic pre-deploy migrations (`preDeployCommand`) and `/api/health` readiness checks
  - **Optional AWS Reference (`infra/`)**: Amazon CloudFront → Application Load Balancer (origin-verified) → ECS Fargate → Private Amazon RDS PostgreSQL 16 + AWS Secrets Manager

See [`docs/database.md`](docs/database.md) and [`docs/aws-deployment.md`](docs/aws-deployment.md) for deep-dive operational guides.

---

## Local Development Setup

### Prerequisites

- **Node.js 20+** (Node 22 recommended to match the Docker runtime)
- **PostgreSQL 16** (via Homebrew or Docker)

### 1. Install Dependencies & Configure Environment

```bash
npm install
cp .env.example .env.local
```

Update `.env.local` with your local PostgreSQL URL and a random 32+ character `ADMIN_SESSION_SECRET`:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/caseandpillow
ADMIN_SESSION_SECRET=replace-with-a-32-plus-byte-random-secret
APP_URL=http://localhost:3000
PAYMENT_PROVIDER=demo
NEXT_PUBLIC_USE_FIXTURES=false
```

> `NEXT_PUBLIC_USE_FIXTURES` defaults to `false` so development and production always read from live PostgreSQL.

### 2. Start Local PostgreSQL

**Homebrew (macOS):**
```bash
brew install postgresql@16
brew services start postgresql@16
createdb caseandpillow
```

**Docker:**
```bash
docker run --name caseandpillow-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=caseandpillow \
  -p 5432:5432 \
  -d postgres:16-alpine
```

### 3. Run Migrations, Seed Catalog & Create an Admin Account

Database migrations and catalog seeding are explicit CLI commands (seeding never auto-runs on application boot):

```bash
# 1. Apply versioned SQL migrations (idempotent)
npm run db:migrate

# 2. Seed Faire first-buy catalog (18" inserts GD18/DL18, basketweave/plush/floral covers, OOS waitlist),
#    and the Quarterly Cover Club plan with 9 pricing tiers (idempotent)
npm run db:seed

# 3. Create an admin user for /admin (safe to re-run to rotate password)
npm run db:create-admin -- \
  --email admin@caseandpillow.com \
  --password "ReplaceWithStrongPassword123!" \
  --name "Studio Admin"
```

### 4. Start the Dev Server

```bash
npm run dev
```

Visit:
- Storefront: `http://localhost:3000`
- Admin Portal: `http://localhost:3000/admin`
- Health Check: `http://localhost:3000/api/health`

### Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Cloud Deployment: Render Blueprint (Recommended)

The repository includes a production-ready Render Blueprint ([`render.yaml`](render.yaml)) that provisions both the Dockerized Next.js web service and a managed PostgreSQL 16 database in Render's `ohio` region.

### Plan & Cost Options

| Tier | Web Service | PostgreSQL 16 | Est. Cost | Notes |
| --- | --- | --- | --- | --- |
| **Always-On (Default)** | `starter` ($7/mo) | `basic-256mb` ($7/mo) | **~$14 / month** | Zero cold starts, persistent storage, automated pre-deploy migrations (`preDeployCommand`) |
| **Temporary Demo** | `free` ($0/mo) | `free` ($0/mo) | **$0 / month** | Web service spins down on idle; free DB expires after 30 days. Remove `preDeployCommand` and run migrations manually. |

### 1. Deploy via Render Blueprint

1. Push this repository to GitHub (or GitLab).
2. In the [Render Dashboard](https://dashboard.render.com/), click **New → Blueprint** and select this repository.
3. Render detects [`render.yaml`](render.yaml) and previews:
   - Managed PostgreSQL 16 database (`caseandpillow-db`) wired automatically to `DATABASE_URL`
   - Docker web service (`caseandpillow`) built from `./Dockerfile` with `healthCheckPath: /api/health`
   - Auto-generated `ADMIN_SESSION_SECRET` and `COOKIE_SECURE=true`
4. When prompted for `APP_URL`, enter `https://caseandpillow.onrender.com` (or your custom domain, e.g., `https://caseandpillow.com`).
5. Click **Apply**. On every deploy, Render automatically runs `preDeployCommand: node scripts/migrate.mjs` to apply versioned SQL migrations before routing traffic to the new container.

### 2. One-Time Catalog Seeding & Admin Setup

Catalog seeding and admin creation remain explicit (never auto-run on container boot). Once the first deploy succeeds, open **Render Dashboard → `caseandpillow` → Shell** and run:

```bash
# 1. Seed Faire catalog (4 seasons, GD18/DL18 inserts, real cover SKUs, Quarterly Cover Club)
node scripts/seed.mjs

# 2. Create an admin user for /admin (idempotent; re-run to rotate password)
node scripts/create-admin.mjs \
  --email admin@caseandpillow.com \
  --password "ReplaceWithStrongPassword123!" \
  --name "Studio Admin"
```

Verify the live deployment:
- Health check: `https://<your-service>.onrender.com/api/health` (`{"status":"ok","database":"ok",...}`)
- Storefront: `https://<your-service>.onrender.com/`
- Admin portal: `https://<your-service>.onrender.com/admin`

### 3. Attaching a Custom Domain in Render (Zero App Code Changes)

1. Open **Render Dashboard → `caseandpillow` → Settings → Custom Domains** and add your domain (e.g., `caseandpillow.com` or `shop.caseandpillow.com`).
2. Add the DNS `CNAME` (for subdomains) or `A` / `ALIAS` (for apex domains) record shown by Render at your DNS registrar.
3. Render automatically provisions and renews a free Let's Encrypt TLS certificate.
4. Update the `APP_URL` environment variable in **Environment** to `https://<your-custom-domain>` — no application code changes are needed.

---

## AWS Infrastructure & Deployment (Optional Reference)

All AWS infrastructure is defined with Terraform in [`infra/`](infra/) (`us-east-1` by default):

- **Networking & Security**: Dedicated VPC with public subnets (ALB) and isolated private subnets for RDS PostgreSQL (`publicly_accessible = false`, TLS enforced via `rds.force_ssl = 1`). ALB accepts traffic only from AWS CloudFront origin-facing IPs and requires a secret `X-Origin-Verify` header (returning `403` otherwise).
- **Compute & Storage**: ECS Fargate (`0.5 vCPU / 1 GB RAM`), Amazon ECR (`caseandpillow-web`), RDS PostgreSQL 16 (`db.t4g.micro`, 20 GB encrypted `gp3`, 7-day backups), AWS Secrets Manager, and CloudFront (`PriceClass_100`, HTTPS enabled out of the box).
- **Estimated Monthly Cost**: **~$54.33 / month** on default demo-optimized settings (`enable_nat_gateway = false`, `X86_64`), or **~$50.73 / month** on `ARM64` (Graviton2). Full breakdown and cost levers are documented in [`infra/COST_ESTIMATE.md`](infra/COST_ESTIMATE.md).

### Deploying to AWS

1. **Provision Infrastructure (one-time):**
   ```bash
   cp infra/terraform.tfvars.example infra/terraform.tfvars
   cd infra
   AWS_PROFILE=caseandpillow terraform init
   AWS_PROFILE=caseandpillow terraform apply
   ```
2. **Local Build, Migration & Rollout:**
   ```bash
   # Build image, push to ECR, run migrations on ECS, and deploy web service
   ./infra/scripts/deploy.sh

   # Explicit one-time seed & admin creation inside the VPC
   ./infra/scripts/run-task.sh seed
   ./infra/scripts/run-task.sh create-admin -- --email admin@caseandpillow.com --password '<strong-password>'
   ```
3. **Automated CI/CD via GitHub Actions OIDC (`.github/workflows/deploy.yml`):**
   - Configure repository secret `AWS_ROLE_TO_ASSUME` (from `terraform -chdir=infra output -raw github_actions_role_arn`) and optional variable `APP_URL`.
   - Every push to `main` builds and pushes to ECR, executes `node scripts/migrate.mjs` as a blocking ECS task, rolls out the updated ECS web service, and verifies `GET /api/health`.
   - Seeding can be triggered manually via **Actions → Deploy to AWS → Run workflow** (`run_seed = true`).

### Attaching a Custom Domain Later (Zero App Code Changes)

1. Request and validate an ACM TLS certificate in **`us-east-1`** for your domain (e.g., `shop.caseandpillow.com`).
2. Set `custom_domain_name` and `acm_certificate_arn` in `infra/terraform.tfvars` and run `terraform apply` inside `infra/`.
   - Terraform updates the CloudFront distribution aliases + TLS certificate and wires `APP_URL=https://<custom_domain_name>` into the ECS task definition automatically.
3. Point your DNS `ALIAS` / `CNAME` record to `terraform -chdir=infra output -raw cloudfront_domain_name` and trigger a redeploy. No application code changes are needed.

For full step-by-step instructions, see [`docs/aws-deployment.md`](docs/aws-deployment.md).
