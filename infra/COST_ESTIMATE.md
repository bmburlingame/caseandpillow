# Case And Pillow — Estimated Monthly AWS Cost (`us-east-1`)

All figures below use **AWS `us-east-1` On-Demand pricing** (730 hours/month) for a live demo/low-traffic production e-commerce storefront (`caseandpillow`). Prices exclude any applicable AWS Free Tier credits unless noted.

---

## Default Configuration (Demo Cost-Optimized: `enable_nat_gateway = false`, `X86_64`)

| AWS Service | Configuration & Assumptions | Unit Rate (`us-east-1`) | Est. Monthly Cost |
| --- | --- | --- | ---: |
| **ECS Fargate (Web)** | 1 task, 0.5 vCPU + 1 GB RAM, Linux/X86_64, 730 hrs/mo | `$0.04048`/vCPU-hr + `$0.004445`/GB-hr | **$18.02** |
| **ECS Fargate (One-off Tasks)** | 0.25 vCPU + 0.5 GB RAM (~30 migration/seed runs × 1 min/mo) | Same Fargate rates (billed per second) | **< $0.01** |
| **VPC Public IPv4 (ECS Task)** | 1 public IPv4 on the running Fargate task (`enable_nat_gateway = false`) | `$0.005`/IPv4-hr × 730 hrs | **$3.65** |
| **RDS PostgreSQL 16 Compute** | `db.t4g.micro` (2 vCPU, 1 GB RAM), Single-AZ, 730 hrs/mo | `$0.016`/hr | **$11.68** |
| **RDS Storage & Backups** | 20 GB `gp3` encrypted SSD + 7-day automated backups (up to 20 GB backup included free) | `$0.115`/GB-mo (`gp3`) | **$2.30** |
| **Application Load Balancer** | 1 internet-facing ALB + ~0.17 avg LCU for light demo traffic | `$0.0225`/hr (`$16.43`) + `$0.008`/LCU-hr (~`$1.00`) | **$17.43** |
| **Amazon CloudFront** | `PriceClass_100` (US/EU); AWS Always Free Tier includes 1 TB egress + 10M requests/mo | `$0.00` within Always Free Tier | **$0.00** |
| **Amazon ECR** | Private repo `caseandpillow-web`, lifecycle keeps ≤10 images (~1–2 GB deduplicated) | `$0.10`/GB-mo | **$0.20** |
| **AWS Secrets Manager** | 2 secrets (`database` + `app`), minimal API calls | `$0.40`/secret-mo + `$0.05`/10k API calls | **$0.80** |
| **CloudWatch Logs** | 2 log groups (`/ecs/caseandpillow/web`, `/migrations`), 14-day retention, ~0.5 GB/mo; Container Insights disabled | `$0.50`/GB ingest + `$0.03`/GB-mo storage | **$0.25** |
| **NAT Gateway** | Disabled by default (`enable_nat_gateway = false`) | — | **$0.00** |
| **Total (Default)** | **Full HTTPS storefront + private RDS PostgreSQL 16** | | **~$54.33 / month** |

> **Security note on `enable_nat_gateway = false`:**
> Even with NAT Gateway disabled, **RDS PostgreSQL ALWAYS runs in isolated private subnets with `publicly_accessible = false`** and a security group accepting TCP 5432 ONLY from the ECS task security group. The ECS Fargate task security group accepts inbound traffic **ONLY on port 3000 from the ALB security group** (never from the internet), and the ALB itself restricts ingress to the AWS-managed CloudFront prefix list PLUS requires the secret `X-Origin-Verify` header (returning HTTP `403` to direct origin requests).

---

## Optional Variants & Cost Levers

| Option | Delta vs Default | New Est. Monthly Total | Notes |
| --- | ---: | ---: | --- |
| **Switch Fargate to `ARM64` (Graviton2)** (`ecs_cpu_architecture = "ARM64"`) | **-$3.60 / mo** | **~$50.73 / mo** | 20% lower Fargate compute (`$14.42/mo` vs `$18.02/mo`); build images for `linux/arm64`. |
| **Enable Private Subnets for ECS** (`enable_nat_gateway = true`) | **+$33.85 / mo** | **~$88.18 / mo** | Adds 1 NAT Gateway (`$32.85/mo`) + ~20 GB NAT data processing (`~$0.90/mo`); NAT EIP (`$3.65/mo`) replaces ECS task public IPv4 (`$3.65/mo`). |
| **Pause Web Compute Between Demos** (`ecs_desired_count = 0`) | **-$21.67 / mo** | **~$32.66 / mo** | Stops ECS Fargate task + its public IPv4 while keeping RDS, ALB, and CloudFront intact. |
| **Enable RDS Multi-AZ** (production HA) | **+$13.98 / mo** | **~$68.31 / mo** | Doubles RDS compute + storage for automatic standby failover. |
| **Custom Domain + Route 53 Hosted Zone** | **+$0.50 / mo** | **~$54.83 / mo** | ACM public TLS certificate is free (`$0.00`); Route 53 hosted zone is `$0.50/mo` if DNS is hosted on AWS. |
| **Full Teardown** (`terraform destroy`) | **-$54.33 / mo** | **$0.00 / mo** | Removes all resources cleanly (`db_deletion_protection = false`, `secret_recovery_window_days = 0` by default). |

---

## Notes on Free Tier Eligibility

- **CloudFront Always Free Tier** (1 TB data transfer out + 10M HTTP/HTTPS requests/month) applies to all AWS accounts indefinitely.
- If the AWS account is within its first 12 months (12-Month Free Tier), RDS `db.t4g.micro` (750 hrs/mo + 20 GB storage) may reduce the RDS line item by up to `$13.98/mo`. The table above assumes an established AWS account with no 12-month Free Tier remaining.
