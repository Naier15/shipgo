#!/usr/bin/env bash
# Деплой на prod-сервер: переключение ветки, сборка, очистка диска.
# Локально:
#   make deploy b=<branch> [app=<service>]              # build-d (с кэшем)
#   make deploy clean b=<branch> [app=<service>]        # build-no-cache
#   Несколько сервисов: app=front,back
set -euo pipefail

# Нормализует front,back / front / "front back" -> front,back (без пробелов для ssh).
normalize_apps_csv() {
  local value="${1//,/ }"
  value="${value#"${value%%[![:space:]]*}"}"
  value="${value%"${value##*[![:space:]]}"}"
  value="${value// /,}"
  printf '%s' "$value"
}

apps_display() {
  local value="${1//,/ }"
  printf '%s' "$value"
}

BRANCH="${1:-}"
APPS_CSV="$(normalize_apps_csv "${2:-}")"
NO_CACHE="${3:-}"
if [[ -z "$BRANCH" ]]; then
  echo "Usage: make deploy b=<branch> [app=<service>]" >&2
  echo "       make deploy clean b=<branch> [app=<service>]  # rebuild without cache" >&2
  echo "       Multiple services: app=front,back" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SSH_KEY="${SHIPGO_SSH_KEY:-$ROOT/configs/data/ssh/shipgo}"
SSH_HOST="${SHIPGO_SSH_HOST:-root@89.108.88.33}"
REMOTE_DIR="${SHIPGO_REMOTE_DIR:-/home}"

if [[ ! -f "$SSH_KEY" ]]; then
  echo "SSH key not found: $SSH_KEY" >&2
  exit 1
fi

BUILD_TARGET="build-d"
if [[ -n "$NO_CACHE" && "$NO_CACHE" != "0" ]]; then
  BUILD_TARGET="build-no-cache"
fi

if [[ -n "$APPS_CSV" ]]; then
  echo "==> Deploy branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), services: $(apps_display "$APPS_CSV") (${BUILD_TARGET})"
else
  echo "==> Deploy branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), all services (${BUILD_TARGET})"
fi

ssh -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new "$SSH_HOST" bash -s -- "$BRANCH" "$REMOTE_DIR" "$APPS_CSV" "$BUILD_TARGET" <<'REMOTE'
set -euo pipefail

BRANCH="$1"
REMOTE_DIR="$2"
APPS_CSV="${3:-}"
BUILD_TARGET="${4:-build-d}"

cd "$REMOTE_DIR"

if [[ ! -d .git ]]; then
  echo "Not a git repository: $REMOTE_DIR" >&2
  exit 1
fi

echo "==> git fetch"
git fetch origin --prune

echo "==> git switch ${BRANCH}"
if git show-ref --verify --quiet "refs/heads/${BRANCH}"; then
  git switch "${BRANCH}"
elif git show-ref --verify --quiet "refs/remotes/origin/${BRANCH}"; then
  git switch -c "${BRANCH}" --track "origin/${BRANCH}"
else
  echo "Branch not found locally or on origin: ${BRANCH}" >&2
  exit 1
fi

echo "==> git pull"
git pull --ff-only origin "${BRANCH}"

if [[ -n "$APPS_CSV" ]]; then
  export app="${APPS_CSV//,/ }"
  echo "==> make ${BUILD_TARGET} env=prod (services: ${app})"
  make "${BUILD_TARGET}" env=prod
else
  echo "==> make ${BUILD_TARGET} env=prod (all services)"
  make "${BUILD_TARGET}" env=prod
fi

# Автомиграция только если в деплое есть back (или деплой всех сервисов).
if [[ -z "$APPS_CSV" || ",${APPS_CSV}," == *",back,"* ]]; then
  echo "==> migrate if models changed, else skip"
  make migrate-if-needed env=prod
fi

echo "==> disk cleanup"
docker builder prune -af
docker image prune -f

echo "==> disk usage"
df -h / | tail -1
docker system df

echo "==> done"
REMOTE
