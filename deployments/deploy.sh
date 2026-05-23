#!/usr/bin/env bash
# Деплой на prod-сервер: переключение ветки, сборка/restart, очистка диска.
# Локально:
#   make deploy b=<branch> [app=<service>]
#   make deploy r b=<branch> [app=<service>]   # без пересборки, только restart
set -euo pipefail

BRANCH="${1:-}"
APPS="${2:-}"
RESTART="${3:-}"
if [[ -z "$BRANCH" ]]; then
  echo "Usage: make deploy b=<branch> [app=<service>]" >&2
  echo "       make deploy r b=<branch> [app=<service>]" >&2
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

if [[ "$RESTART" == "1" ]]; then
  if [[ -n "$APPS" ]]; then
    echo "==> Restart branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), services: ${APPS}"
  else
    echo "==> Restart branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), all services"
  fi
else
  if [[ -n "$APPS" ]]; then
    echo "==> Deploy branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), services: ${APPS}"
  else
    echo "==> Deploy branch '${BRANCH}' on ${SSH_HOST} (${REMOTE_DIR}), all services"
  fi
fi

ssh -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new "$SSH_HOST" bash -s -- "$BRANCH" "$REMOTE_DIR" "$APPS" "$RESTART" <<'REMOTE'
set -euo pipefail

BRANCH="$1"
REMOTE_DIR="$2"
APPS="${3:-}"
RESTART="${4:-}"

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

if [[ "$RESTART" == "1" ]]; then
  if [[ -n "$APPS" ]]; then
    echo "==> make restart env=prod app=${APPS}"
    make restart env=prod app="$APPS"
  else
    echo "==> make restart env=prod (all services)"
    make restart env=prod
  fi

  echo "==> done (restart only)"
  exit 0
fi

if [[ -n "$APPS" ]]; then
  echo "==> make build-no-cache env=prod app=${APPS}"
  make build-no-cache env=prod app="$APPS"
else
  echo "==> make build-no-cache env=prod (all services)"
  make build-no-cache env=prod
fi

echo "==> disk cleanup"
docker builder prune -af
docker image prune -f

echo "==> disk usage"
df -h / | tail -1
docker system df

echo "==> done"
REMOTE
