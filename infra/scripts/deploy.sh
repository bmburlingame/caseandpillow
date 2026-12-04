#!/usr/bin/env bash
# Build, push to ECR, run DB migrations as an explicit ECS release task, and
# roll out the new image to the Case And Pillow ECS Fargate web service.
#
# Usage:
#   ./infra/scripts/deploy.sh              # build, push, migrate, deploy
#   ./infra/scripts/deploy.sh --seed       # also run explicit seed task after migrations
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$INFRA_DIR/.." && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/aws-env.sh"

RUN_SEED=false
for arg in "$@"; do
  case "$arg" in
    --seed) RUN_SEED=true ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--seed]" >&2
      exit 1
      ;;
  esac
done

verify_aws_account

ECR_URL="$(terraform -chdir="$INFRA_DIR" output -raw ecr_repository_url)"
CLUSTER="$(terraform -chdir="$INFRA_DIR" output -raw ecs_cluster_name)"
SERVICE="$(terraform -chdir="$INFRA_DIR" output -raw ecs_service_name)"
WEB_FAMILY="$(terraform -chdir="$INFRA_DIR" output -raw web_task_definition_family)"
MIGRATION_FAMILY="$(terraform -chdir="$INFRA_DIR" output -raw migration_task_definition_family)"
APP_URL="$(terraform -chdir="$INFRA_DIR" output -raw app_url)"

IMAGE_TAG="$(git -C "$REPO_ROOT" rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)"
IMAGE_URI="${ECR_URL}:${IMAGE_TAG}"
LATEST_URI="${ECR_URL}:latest"
PLATFORM="${DOCKER_PLATFORM:-linux/amd64}"

echo "==> Deploying Case And Pillow ($IMAGE_TAG) to account $CALLER_ACCOUNT ($AWS_REGION)"

echo "==> Logging in to ECR"
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "${ECR_URL%/*}"

echo "==> Building Docker image for $PLATFORM"
docker buildx build \
  --platform "$PLATFORM" \
  --tag "$IMAGE_URI" \
  --tag "$LATEST_URI" \
  --push \
  "$REPO_ROOT"

register_td() {
  local family="$1"
  local new_td_json
  new_td_json="$(aws ecs describe-task-definition --task-definition "$family" --query 'taskDefinition' --output json \
    | jq --arg img "$IMAGE_URI" '
        del(.taskDefinitionArn, .revision, .status, .requiresAttributes, .compatibilities, .registeredAt, .registeredBy)
        | .containerDefinitions[0].image = $img
      ')"
  aws ecs register-task-definition \
    --cli-input-json "$new_td_json" \
    --query 'taskDefinition.taskDefinitionArn' \
    --output text
}

echo "==> Registering migration task definition with $IMAGE_URI"
MIGRATION_TD_ARN="$(register_td "$MIGRATION_FAMILY")"

echo "==> Running explicit release-step DB migrations"
MIGRATION_TASK_DEF="$MIGRATION_TD_ARN" "$SCRIPT_DIR/run-task.sh" migrate

if [ "$RUN_SEED" = "true" ]; then
  echo "==> Running explicit database seed (--seed requested)"
  MIGRATION_TASK_DEF="$MIGRATION_TD_ARN" "$SCRIPT_DIR/run-task.sh" seed
fi

echo "==> Registering web task definition with $IMAGE_URI"
WEB_TD_ARN="$(register_td "$WEB_FAMILY")"

echo "==> Updating ECS service '$SERVICE' in cluster '$CLUSTER'"
aws ecs update-service \
  --cluster "$CLUSTER" \
  --service "$SERVICE" \
  --task-definition "$WEB_TD_ARN" \
  --force-new-deployment >/dev/null

echo "==> Waiting for ECS service to reach steady state..."
aws ecs wait services-stable --cluster "$CLUSTER" --services "$SERVICE"

echo "==> Verifying health endpoint: ${APP_URL}/api/health"
curl -fsS "${APP_URL}/api/health" && echo
echo "==> Deploy complete: ${APP_URL}"
