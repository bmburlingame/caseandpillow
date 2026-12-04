output "cloudfront_url" {
  description = "Public HTTPS URL via CloudFront default domain (*.cloudfront.net)."
  value       = "https://${aws_cloudfront_distribution.web.domain_name}"
}

output "app_url" {
  description = "Canonical public HTTPS URL passed to APP_URL (uses custom domain when configured)."
  value       = local.app_url
}

output "cloudfront_domain_name" {
  description = "CloudFront distribution domain name."
  value       = aws_cloudfront_distribution.web.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID (for cache invalidations if ever needed)."
  value       = aws_cloudfront_distribution.web.id
}

output "ecr_repository_url" {
  description = "Amazon ECR repository URL for pushing Docker images."
  value       = aws_ecr_repository.web.repository_url
}

output "ecs_cluster_name" {
  description = "ECS Fargate cluster name."
  value       = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  description = "ECS Fargate web service name."
  value       = aws_ecs_service.web.name
}

output "web_task_definition_family" {
  description = "ECS task definition family for the web service."
  value       = aws_ecs_task_definition.web.family
}

output "migration_task_definition_arn" {
  description = "ECS task definition ARN for one-off migration, seed, and admin tasks."
  value       = aws_ecs_task_definition.migration.arn
}

output "migration_task_definition_family" {
  description = "ECS task definition family for one-off migration, seed, and admin tasks."
  value       = aws_ecs_task_definition.migration.family
}

output "rds_endpoint" {
  description = "Private RDS PostgreSQL endpoint (accessible only from ECS tasks inside VPC)."
  value       = aws_db_instance.postgres.endpoint
}

output "db_secret_arn" {
  description = "Secrets Manager ARN for database credentials and DATABASE_URL (value never exported)."
  value       = aws_secretsmanager_secret.db_credentials.arn
}

output "app_secret_arn" {
  description = "Secrets Manager ARN for application session secrets (value never exported)."
  value       = aws_secretsmanager_secret.app_secrets.arn
}

output "github_actions_role_arn" {
  description = "IAM Role ARN for GitHub Actions OIDC (set as GitHub secret AWS_ROLE_TO_ASSUME)."
  value       = var.enable_github_oidc ? aws_iam_role.github_actions_deploy[0].arn : null
}

output "vpc_id" {
  description = "Dedicated Case And Pillow VPC ID."
  value       = aws_vpc.main.id
}

output "public_subnet_ids" {
  description = "Public subnet IDs (2 AZs)."
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "Private subnet IDs (2 AZs — RDS PostgreSQL always runs here)."
  value       = aws_subnet.private[*].id
}

output "ecs_subnet_ids" {
  description = "Subnet IDs used by ECS web and one-off migration/seed tasks."
  value       = local.ecs_subnet_ids
}

output "ecs_assign_public_ip" {
  description = "Whether ECS Fargate tasks assign a public IP (true when enable_nat_gateway = false)."
  value       = local.ecs_assign_public_ip
}

output "ecs_security_group_id" {
  description = "Security group ID attached to ECS web and migration/seed tasks."
  value       = aws_security_group.ecs_tasks.id
}
