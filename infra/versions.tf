terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Optional S3 remote state backend (100% separate key from any other project).
  # After bootstrapping a dedicated state bucket (see docs/aws-deployment.md),
  # uncomment this block and run `terraform init -migrate-state`.
  #
  # backend "s3" {
  #   bucket         = "caseandpillow-tfstate-<AWS_ACCOUNT_ID>-us-east-1"
  #   key            = "caseandpillow/prod/terraform.tfstate"
  #   region         = "us-east-1"
  #   encrypt        = true
  #   dynamodb_table = "caseandpillow-tflock"
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "terraform"
      Repository  = var.github_repo
    }
  }
}
