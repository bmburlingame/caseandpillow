variable "project_name" {
  description = "Distinct resource prefix for Case And Pillow (kept 100% separate from Tempo/fitflow)."
  type        = string
  default     = "caseandpillow"
}

variable "environment" {
  description = "Deployment environment label (e.g. prod, staging)."
  type        = string
  default     = "prod"
}

variable "aws_region" {
  description = "AWS region for all regional resources (follows Tempo convention: us-east-1)."
  type        = string
  default     = "us-east-1"
}

# -----------------------------------------------------------------------------
# Networking
# -----------------------------------------------------------------------------
variable "vpc_cidr" {
  description = "CIDR block for the dedicated Case And Pillow VPC."
  type        = string
  default     = "10.42.0.0/16"
}

variable "enable_nat_gateway" {
  description = <<-EOT
    When false (default, demo cost-optimized): ECS Fargate tasks run in public subnets with
    assign_public_ip = true and a strict security group allowing inbound traffic ONLY on port 3000
    from the ALB security group. RDS PostgreSQL ALWAYS remains in isolated private subnets with
    publicly_accessible = false. Saves ~$33.85/month vs running a NAT Gateway.

    When true: Provisions a NAT Gateway so ECS Fargate tasks run in private subnets with no
    public IP addresses.
  EOT
  type        = bool
  default     = false
}

# -----------------------------------------------------------------------------
# ECS Fargate & Application
# -----------------------------------------------------------------------------
variable "ecs_cpu" {
  description = "Fargate CPU units for the web service task (512 = 0.5 vCPU)."
  type        = number
  default     = 512
}

variable "ecs_memory" {
  description = "Fargate memory (MiB) for the web service task (1024 = 1 GB)."
  type        = number
  default     = 1024
}

variable "ecs_desired_count" {
  description = "Desired number of running web tasks (set to 0 temporarily to pause compute spend)."
  type        = number
  default     = 1
}

variable "ecs_cpu_architecture" {
  description = "Fargate CPU architecture: X86_64 (default, native on GitHub ubuntu-latest) or ARM64 (Graviton2, ~20% cheaper)."
  type        = string
  default     = "X86_64"

  validation {
    condition     = contains(["X86_64", "ARM64"], var.ecs_cpu_architecture)
    error_message = "ecs_cpu_architecture must be either \"X86_64\" or \"ARM64\"."
  }
}

variable "container_port" {
  description = "Port on which the Next.js standalone server listens."
  type        = number
  default     = 3000
}

variable "image_tag" {
  description = "Initial ECR image tag referenced by the ECS task definitions."
  type        = string
  default     = "latest"
}

variable "payment_provider" {
  description = "Payment provider mode passed to the Next.js app."
  type        = string
  default     = "demo"
}

variable "log_retention_days" {
  description = "CloudWatch Logs retention in days for ECS web and migration log groups."
  type        = number
  default     = 14
}

# -----------------------------------------------------------------------------
# Amazon RDS for PostgreSQL
# -----------------------------------------------------------------------------
variable "db_name" {
  description = "Initial PostgreSQL database name."
  type        = string
  default     = "caseandpillow"
}

variable "db_username" {
  description = "Master PostgreSQL username."
  type        = string
  default     = "caseandpillow_app"
}

variable "db_instance_class" {
  description = "RDS instance class (db.t4g.micro is cost-efficient Graviton PostgreSQL)."
  type        = string
  default     = "db.t4g.micro"
}

variable "db_engine_version" {
  description = "PostgreSQL engine version (major version 16 selects latest 16.x)."
  type        = string
  default     = "16"
}

variable "db_allocated_storage" {
  description = "Initial allocated gp3 SSD storage in GiB."
  type        = number
  default     = 20
}

variable "db_max_allocated_storage" {
  description = "Maximum storage autoscaling threshold in GiB."
  type        = number
  default     = 50
}

variable "db_backup_retention_period" {
  description = "Number of days to retain automated RDS backups."
  type        = number
  default     = 7
}

variable "db_deletion_protection" {
  description = "Enable RDS deletion protection (false by default for easy demo teardown; set true for production)."
  type        = bool
  default     = false
}

variable "db_skip_final_snapshot" {
  description = "Skip final RDS snapshot on destroy (true for demo teardown; set false for production)."
  type        = bool
  default     = true
}

variable "secret_recovery_window_days" {
  description = "Secrets Manager recovery window in days (0 enables immediate cleanup on demo destroy; set 30 for production)."
  type        = number
  default     = 0
}

# -----------------------------------------------------------------------------
# CloudFront & Optional Custom Domain
# -----------------------------------------------------------------------------
variable "cloudfront_price_class" {
  description = "CloudFront price class (PriceClass_100 covers North America & Europe, matching Tempo)."
  type        = string
  default     = "PriceClass_100"
}

variable "custom_domain_name" {
  description = "Optional custom domain name for CloudFront (e.g. shop.caseandpillow.com). Leave empty to use *.cloudfront.net."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "Optional ACM certificate ARN in us-east-1. Required when custom_domain_name is non-empty."
  type        = string
  default     = ""
}

# -----------------------------------------------------------------------------
# GitHub Actions OIDC
# -----------------------------------------------------------------------------
variable "enable_github_oidc" {
  description = "Create a least-privilege IAM role for GitHub Actions OIDC deployments."
  type        = bool
  default     = true
}

variable "create_github_oidc_provider" {
  description = "Create the account-level GitHub OIDC IAM identity provider. Set false if token.actions.githubusercontent.com already exists in this AWS account."
  type        = bool
  default     = true
}

variable "github_repo" {
  description = "GitHub repository allowed to assume the deploy role (owner/repo)."
  type        = string
  default     = "bmburlingame/caseandpillow"
}

variable "github_branch" {
  description = "Git branch allowed to assume the deploy role."
  type        = string
  default     = "main"
}
