#!/usr/bin/env bash
# Scoped marketplace commerce wipe on the OVH VPS (keeps staff + platform config).
#
# Preview (safe):
#   cd /opt/sellnearby
#   DRY_RUN=1 ./infra/scripts/clean-marketplace-commerce-prod-docker.sh
#
# Apply:
#   CONFIRM=DELETE_MARKETPLACE_COMMERCE ./infra/scripts/clean-marketplace-commerce-prod-docker.sh
#
# Optional keep list (extra emails beyond ADMIN / SUPER_ADMIN):
#   KEEP_EMAILS="founder@sellnearby.ie" CONFIRM=DELETE_MARKETPLACE_COMMERCE \
#     ./infra/scripts/clean-marketplace-commerce-prod-docker.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE_DIR="$ROOT_DIR/infra/docker"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-$COMPOSE_DIR/.env.prod}"
MIGRATE_IMAGE="${MIGRATE_IMAGE:-cm-api-migrate}"
DRY_RUN="${DRY_RUN:-0}"
CONFIRM="${CONFIRM:-}"
KEEP_EMAILS="${KEEP_EMAILS:-}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: Missing $ENV_FILE"
  exit 1
fi

if [[ "$DRY_RUN" != "1" && "$CONFIRM" != "DELETE_MARKETPLACE_COMMERCE" ]]; then
  echo "ERROR: Preview with DRY_RUN=1, or apply with CONFIRM=DELETE_MARKETPLACE_COMMERCE"
  exit 1
fi

# shellcheck disable=SC1090
set -a && source "$ENV_FILE" && set +a

cd "$COMPOSE_DIR"

echo "==> Ensuring postgres is up"
docker compose -f "$COMPOSE_FILE" --env-file .env.prod up -d postgres
for _ in $(seq 1 30); do
  if docker compose -f "$COMPOSE_FILE" --env-file .env.prod exec -T postgres pg_isready -U cm >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

echo "==> Building $MIGRATE_IMAGE (builder) for cleanup script"
docker build -f "$ROOT_DIR/infra/docker/Dockerfile.api" --target builder -t "$MIGRATE_IMAGE" "$ROOT_DIR"

POSTGRES_CID="$(docker compose -f "$COMPOSE_FILE" --env-file .env.prod ps -q postgres | head -1)"
NETWORK="$(docker inspect "$POSTGRES_CID" -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')"

echo "==> Running clean-marketplace-commerce.ts (DRY_RUN=$DRY_RUN)"
docker run --rm \
  --network "$NETWORK" \
  -e NODE_ENV=production \
  -e "DRY_RUN=${DRY_RUN}" \
  -e "CONFIRM=${CONFIRM}" \
  -e "KEEP_EMAILS=${KEEP_EMAILS}" \
  -e "DATABASE_URL=postgresql://cm:${POSTGRES_PASSWORD}@postgres:5432/community_marketplace" \
  -e "JWT_SECRET=${JWT_SECRET}" \
  "$MIGRATE_IMAGE" \
  sh -c "cd apps/api && pnpm exec ts-node -P tsconfig.scripts.json scripts/clean-marketplace-commerce.ts"

echo "==> Done. Stripe Dashboard history is unchanged; only the app DB was cleaned."
echo "    Restart api/web if search indexes look stale: docker compose -f docker-compose.prod.yml --env-file .env.prod up -d api worker web"
