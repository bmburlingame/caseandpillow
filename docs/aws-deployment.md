# Case And Pillow — AWS Deployment Guide

This guide covers the AWS architecture, Tempo convention alignment & strict separation, initial Terraform provisioning, CI/CD deployments via GitHub Actions OIDC, explicit one-off database tasks (migrations, seeding, admin creation), and attaching a custom domain later with zero application code changes.

---

## 1. Tempo Reference Inspection & Separation

Before designing this stack, `/Users/bryanburlingame/workspace/Tempo` was inspected read-only to align conventions while keeping all Case And Pillow infrastructure **100% separate** from Tempo:

| Dimension | Tempo (`fitflow`) | Case And Pillow (`caseandpillow`) |
| --- | --- | --- |
| **AWS Region** | `us-east-1` | `us-east-1` (adopted) |
| **AWS CLI Profile Pattern** | Repo-local `.env.aws.local` with `AWS_PROFILE=fitflow`, `AWS_ACCOUNT_ID` guard, `aws login` | Repo-local `infra/.env.aws.local` with `AWS_PROFILE=caseandpillow`, `AWS_ACCOUNT_ID` guard, `./infra/scripts/aws-login.sh` (adopted, separate profile) |
| **IaC Tool & Resources** | CloudFormation (`infra/pwa.yaml`, stack `fitflow-pwa`), S3 + CloudFront + Lambda sync API | Terraform (`infra/*.tf`), dedicated VPC, ECR (`caseandpillow-web`), ECS Fargate (`caseandpillow`), private RDS PostgreSQL 16 (`caseandpillow-prod-db`), Secrets Manager (`caseandpillow/prod/*`), ALB, CloudFront, IAM OIDC role (`caseandpillow-prod-github-deploy`) |
| **CloudFront Defaults** | `PriceClass_100`, `http2and3`, `redirect-to-https`, default CloudFront HTTPS cert, security response headers (HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`) | Same CloudFront baseline adopted for dynamic Next.js SSR + static asset caching |
| **Terraform State** | N/A (CloudFormation) | Dedicated S3 state key `caseandpillow/prod/terraform.tfstate` (no overlap with Tempo) |
| **Resource Tags** | N/A | `Project=caseandpillow`, `Environment=prod`, `ManagedBy=terraform` on all resources |

No Tempo S3 buckets, CloudFront distributions, Lambda functions, or CloudFormation stacks are referenced or modified.

---

## 2. Architecture Overview

```text
Browser (HTTPS)
   │
   ▼
Amazon CloudFront (PriceClass_100, *.cloudfront.net or custom domain + ACM cert)
   │  - Caches /_next/static/* and /images/*
   │  - Disables caching & forwards all cookies/headers/query strings for SSR & /api/*
   │  - Injects secret header: X-Origin-Verify: <random-48-char-secret>
   ▼
Application Load Balancer (Public Subnets, HTTP :80)
   │  - Security Group allows inbound :80 ONLY from AWS CloudFront origin-facing prefix list
   │  - Listener rule forwards ONLY when X-Origin-Verify matches; all other requests get HTTP 403
   ▼
ECS Fargate Service (caseandpillow / caseandpillow-prod-web)
   │  - 0.5 vCPU / 1 GB RAM, Next.js 15 standalone server on port 3000
   │  - Security Group allows inbound :3000 ONLY from ALB SG
   │  - Health check: GET /api/health
   │  - Secrets injected via ECS secrets (valueFrom ARN) from AWS Secrets Manager
   ▼
Amazon RDS for PostgreSQL 16 (Private Subnets ONLY, publicly_accessible = false)
   │  - db.t4g.micro, 20 GB gp3 encrypted, 7-day automated backups, rds.force_ssl = 1
   │  - Security Group allows TCP :5432 ONLY from ECS Task SG
```

### Same Container Image for Web + One-Off Tasks
The multi-stage `Dockerfile` produces a single non-root `node:22-alpine` image containing:
- Next.js standalone server (`server.js`, `.next/static`, `public/`)
- Database migrations (`db/migrations/*.sql`) and scripts (`scripts/migrate.mjs`, `scripts/seed.mjs`, `scripts/create-admin.mjs`) plus guaranteed `pg` dependencies
- AWS RDS global CA certificate bundle (`/etc/ssl/certs/rds-global-bundle.pem`) wired via `NODE_EXTRA_CA_CERTS` so PostgreSQL connections with `?sslmode=require` verify RDS TLS cleanly

---

## 3. Prerequisites & AWS Sign-In

1. Tools required locally:
   - AWS CLI v2 (`aws --version`)
   - Terraform `>= 1.5.0`
   - Docker with Buildx (`docker info`)
   - `jq` and `curl`
2. Configure the repo-scoped AWS profile (never committed):
   ```bash
   cp infra/.env.aws.local.example infra/.env.aws.local
   # Edit infra/.env.aws.local to set AWS_PROFILE and optional AWS_ACCOUNT_ID
   ./infra/scripts/aws-login.sh
   ```
3. Verify your AWS identity:
   ```bash
   AWS_PROFILE=caseandpillow aws sts get-caller-identity
   ```
4. Check whether a GitHub Actions OIDC provider already exists in your AWS account:
   ```bash
   AWS_PROFILE=caseandpillow aws iam list-open-id-connect-providers
   ```
   - If `token.actions.githubusercontent.com` **already exists**, set `create_github_oidc_provider = false` in `infra/terraform.tfvars`.
   - If it does **not** exist, leave `create_github_oidc_provider = true` (default).

---

## 4. Provisioning Infrastructure with Terraform

> Review `infra/COST_ESTIMATE.md` (~$54.33/month default in `us-east-1`) before running `terraform apply`.

```bash
cp infra/terraform.tfvars.example infra/terraform.tfvars
# Review infra/terraform.tfvars (especially create_github_oidc_provider and github_repo)

cd infra
AWS_PROFILE=caseandpillow terraform init
AWS_PROFILE=caseandpillow terraform plan
AWS_PROFILE=caseandpillow terraform apply
```

### Optional: Configure Remote S3 State Backend
For team or CI Terraform runs, create a dedicated state bucket and DynamoDB lock table (completely separate from Tempo), then uncomment the `backend "s3"` block in `infra/versions.tf` and run:

```bash
AWS_PROFILE=caseandpillow terraform init -migrate-state
```

---

## 5. Initial Image Push, Migrations, Seeding & Admin Creation

When Terraform first creates the ECS service, ECR is empty until the first image is pushed. Deploy the first release locally (or trigger GitHub Actions):

```bash
# Build, push to ECR, run migrations (node scripts/migrate.mjs), and roll out ECS service:
./infra/scripts/deploy.sh
```

### Explicit Database Seeding (Never Auto-Run on Boot)
Seeding is **strictly opt-in** and never executes automatically on container startup or regular deploys:

```bash
# Run explicit seed once on a fresh environment:
./infra/scripts/run-task.sh seed

# Or combine with a local deploy:
./infra/scripts/deploy.sh --seed
```

### Creating an Admin User
Run `scripts/create-admin.mjs` inside the VPC via an explicit one-off ECS task (RDS is private and unreachable from the public internet):

```bash
./infra/scripts/run-task.sh create-admin -- --email admin@caseandpillow.com --password '<strong-password>'
```
*(Adjust CLI flags to match `scripts/create-admin.mjs`; alternatively pass environment overrides via `aws ecs run-task` if the script reads `ADMIN_EMAIL` / `ADMIN_PASSWORD` from env vars.)*

---

## 6. Automated CI/CD with GitHub Actions OIDC

`.github/workflows/deploy.yml` authenticates to AWS via short-lived OIDC tokens (zero long-lived AWS access keys stored in GitHub).

### One-Time GitHub Repository Configuration
1. Copy the IAM role ARN from Terraform:
   ```bash
   terraform -chdir=infra output -raw github_actions_role_arn
   ```
2. In GitHub → **Settings → Secrets and variables → Actions**:
   - **Repository Secret**:
     - `AWS_ROLE_TO_ASSUME` = `<github_actions_role_arn>`
   - **Repository Variables** (optional; workflow defaults match Terraform defaults):
     - `APP_URL` = output of `terraform -chdir=infra output -raw app_url` (enables post-deploy `/api/health` smoke check)
     - `AWS_REGION` = `us-east-1`

### What Every Push to `main` Does
1. Assumes `AWS_ROLE_TO_ASSUME` via OIDC.
2. Builds the `linux/amd64` Docker image and pushes it to ECR tagged with both `<git-sha>` and `latest`.
3. Registers a new `caseandpillow-prod-migrations` task definition revision pinned to `<git-sha>` and executes `node scripts/migrate.mjs` on ECS Fargate, failing the deployment immediately (with CloudWatch logs printed) if exit code ≠ `0`.
4. Only if manually triggered via **Actions → Deploy to AWS → Run workflow** with `run_seed = true`, executes `node scripts/seed.mjs`.
5. Registers a new `caseandpillow-prod-web` task definition revision pinned to `<git-sha>`, updates the ECS service, waits for `services-stable`, and checks `GET /api/health`.

---

## 7. Attaching a Custom Domain Later (Zero App Code Changes)

The application reads its canonical origin from `APP_URL`, which Terraform automatically wires to `https://<custom_domain_name>` when configured (falling back to `https://<cloudfront_domain_name>`).

To attach a custom domain later:
1. Request an ACM TLS certificate in **`us-east-1`** (CloudFront requires `us-east-1` certificates) for your domain (e.g., `shop.caseandpillow.com`) and complete DNS validation.
2. Add both variables to `infra/terraform.tfvars`:
   ```hcl
   custom_domain_name  = "shop.caseandpillow.com"
   acm_certificate_arn = "arn:aws:acm:us-east-1:<ACCOUNT_ID>:certificate/<CERT_ID>"
   ```
3. Run `AWS_PROFILE=caseandpillow terraform apply` inside `infra/`.
   - CloudFront adds the alternate domain name (CNAME) and attaches the ACM certificate (`TLSv1.2_2021`).
   - Terraform updates `APP_URL` in the ECS task definitions automatically.
4. Create a DNS `ALIAS` (Route 53) or `CNAME` record pointing `shop.caseandpillow.com` to `terraform -chdir=infra output -raw cloudfront_domain_name`.
5. Trigger a quick redeploy (or force a new ECS deployment) so running containers pick up the updated `APP_URL` task definition revision. No application code changes are required.

---

## 8. Pausing or Tearing Down

- **Pause compute between demos** (saves ~$21.67/mo while preserving database & URL):
  ```bash
  AWS_PROFILE=caseandpillow terraform -chdir=infra apply -var="ecs_desired_count=0"
  ```
- **Complete teardown** ($0/mo):
  ```bash
  AWS_PROFILE=caseandpillow terraform -chdir=infra destroy
  ```
