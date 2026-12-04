# Alphanumeric passwords avoid URL-encoding edge cases inside DATABASE_URL
# while providing >190 bits of entropy (32+ chars from 62-char alphabet).
resource "random_password" "db_password" {
  length  = 32
  special = false
}

resource "random_password" "admin_session_secret" {
  length  = 64
  special = false
}

# Shared secret injected by CloudFront as `X-Origin-Verify` and enforced by the
# ALB listener rule so direct requests to the ALB are rejected with 403.
resource "random_password" "cloudfront_origin_verify" {
  length  = 48
  special = false
}

# -----------------------------------------------------------------------------
# Database Secret (credentials + composed DATABASE_URL with TLS required)
# -----------------------------------------------------------------------------
resource "aws_secretsmanager_secret" "db_credentials" {
  name                    = "${var.project_name}/${var.environment}/database"
  description             = "PostgreSQL credentials and DATABASE_URL for Case And Pillow"
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "db_credentials" {
  secret_id = aws_secretsmanager_secret.db_credentials.id

  secret_string = jsonencode({
    username     = var.db_username
    password     = random_password.db_password.result
    host         = aws_db_instance.postgres.address
    port         = aws_db_instance.postgres.port
    dbname       = var.db_name
    DATABASE_URL = "postgresql://${var.db_username}:${random_password.db_password.result}@${aws_db_instance.postgres.address}:${aws_db_instance.postgres.port}/${var.db_name}?sslmode=require"
  })
}

# -----------------------------------------------------------------------------
# Application Secret (ADMIN_SESSION_SECRET)
# -----------------------------------------------------------------------------
resource "aws_secretsmanager_secret" "app_secrets" {
  name                    = "${var.project_name}/${var.environment}/app"
  description             = "Application session secrets for Case And Pillow"
  recovery_window_in_days = var.secret_recovery_window_days
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id

  secret_string = jsonencode({
    ADMIN_SESSION_SECRET = random_password.admin_session_secret.result
  })
}
