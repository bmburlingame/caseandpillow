#!/bin/sh
# Sourced by Case And Pillow AWS helper scripts.
# Loads repo-local AWS profile settings (infra/.env.aws.local) and verifies
# AWS_ACCOUNT_ID if configured — adapted from Tempo's scripts/aws-env.sh pattern.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if [ -f "$INFRA_DIR/.env.aws.local" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$INFRA_DIR/.env.aws.local"
  set +a
fi

if [ -n "${AWS_PROFILE:-}" ]; then
  export AWS_PROFILE
fi

AWS_REGION="${AWS_REGION:-us-east-1}"
export AWS_REGION
export AWS_DEFAULT_REGION="$AWS_REGION"

verify_aws_account() {
  if ! CALLER_ACCOUNT="$(aws sts get-caller-identity --query Account --output text 2>/dev/null)"; then
    echo "AWS credentials are not active for profile '${AWS_PROFILE:-default}'." >&2
    echo "Run: ./infra/scripts/aws-login.sh" >&2
    exit 1
  fi

  if [ -n "${AWS_ACCOUNT_ID:-}" ] && [ "$CALLER_ACCOUNT" != "$AWS_ACCOUNT_ID" ]; then
    echo "Signed-in account $CALLER_ACCOUNT does not match AWS_ACCOUNT_ID=$AWS_ACCOUNT_ID. Aborting." >&2
    exit 1
  fi

  export CALLER_ACCOUNT
}
