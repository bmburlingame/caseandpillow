#!/usr/bin/env bash
# Run a one-off ECS Fargate task (migrate, seed, or create-admin) using the
# migration task definition and stream its exit status and CloudWatch logs.
#
# Usage:
#   ./infra/scripts/run-task.sh migrate
#   ./infra/scripts/run-task.sh seed
#   ./infra/scripts/run-task.sh create-admin [extra args...]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
# shellcheck disable=SC1091
. "$SCRIPT_DIR/aws-env.sh"

verify_aws_account

ACTION="${1:-}"
if [ -z "$ACTION" ]; then
  echo "Usage: $0 <migrate|seed|create-admin> [extra args...]" >&2
  exit 1
fi
shift

case "$ACTION" in
  migrate)
    CMD_ARRAY=("node" "scripts/migrate.mjs" "$@")
    ;;
  seed)
    CMD_ARRAY=("node" "scripts/seed.mjs" "$@")
    ;;
  create-admin)
    CMD_ARRAY=("node" "scripts/create-admin.mjs" "$@")
    ;;
  *)
    echo "Unknown action '$ACTION'. Expected: migrate, seed, or create-admin." >&2
    exit 1
    ;;
esac

CLUSTER="${ECS_CLUSTER:-$(terraform -chdir="$INFRA_DIR" output -raw ecs_cluster_name)}"
SERVICE="${ECS_SERVICE:-$(terraform -chdir="$INFRA_DIR" output -raw ecs_service_name)}"
TASK_DEF="${MIGRATION_TASK_DEF:-$(terraform -chdir="$INFRA_DIR" output -raw migration_task_definition_family)}"
LOG_GROUP="/ecs/caseandpillow/migrations"

NETWORK_CONFIG="$(aws ecs describe-services \
  --cluster "$CLUSTER" \
  --services "$SERVICE" \
  --query 'services[0].networkConfiguration' \
  --output json)"

CMD_JSON="$(printf '%s\n' "${CMD_ARRAY[@]}" | jq -R . | jq -s .)"
OVERRIDES="$(jq -n --argjson cmd "$CMD_JSON" '{containerOverrides: [{name: "migrate", command: $cmd}]}')"

echo "==> Starting one-off ECS task ($ACTION) in cluster '$CLUSTER' (account $CALLER_ACCOUNT, $AWS_REGION)"
TASK_ARN="$(aws ecs run-task \
  --cluster "$CLUSTER" \
  --launch-type FARGATE \
  --task-definition "$TASK_DEF" \
  --network-configuration "$NETWORK_CONFIG" \
  --overrides "$OVERRIDES" \
  --query 'tasks[0].taskArn' \
  --output text)"

TASK_ID="${TASK_ARN##*/}"
echo "==> Waiting for task $TASK_ID to finish..."
aws ecs wait tasks-stopped --cluster "$CLUSTER" --tasks "$TASK_ARN"

TASK_DESC="$(aws ecs describe-tasks --cluster "$CLUSTER" --tasks "$TASK_ARN" --output json)"
EXIT_CODE="$(printf '%s' "$TASK_DESC" | jq -r '.tasks[0].containers[0].exitCode // "null"')"
STOPPED_REASON="$(printf '%s' "$TASK_DESC" | jq -r '.tasks[0].stoppedReason // ""')"

echo "==> CloudWatch Logs ($LOG_GROUP / task/migrate/$TASK_ID):"
aws logs get-log-events \
  --log-group-name "$LOG_GROUP" \
  --log-stream-name "task/migrate/$TASK_ID" \
  --query 'events[].message' \
  --output text 2>/dev/null || echo "(No log events found yet)"

if [ "$EXIT_CODE" != "0" ]; then
  echo "ERROR: ECS task '$ACTION' failed (exitCode=$EXIT_CODE, stoppedReason=$STOPPED_REASON)" >&2
  exit 1
fi

echo "==> ECS task '$ACTION' completed successfully (exitCode=0)."
