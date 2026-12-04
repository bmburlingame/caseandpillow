#!/bin/sh
# Signs the Case And Pillow AWS profile in through the AWS Console in your browser.
# Adapted from Tempo's scripts/aws-login.sh; credentials stay scoped to this profile.
set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/aws-env.sh"

PROFILE="${AWS_PROFILE:-caseandpillow}"
aws configure set region "$AWS_REGION" --profile "$PROFILE"

echo "Signing in AWS profile '$PROFILE' (region $AWS_REGION)..."
aws login --profile "$PROFILE"

echo
echo "Signed in as:"
aws sts get-caller-identity --profile "$PROFILE" --output table
echo "Tip: set AWS_ACCOUNT_ID in infra/.env.aws.local so deploys refuse any other account."
