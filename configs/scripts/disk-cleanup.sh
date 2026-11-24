#!/bin/bash
# Безопасная очистка диска на сервере
set -euo pipefail

echo "=== BEFORE ==="
df -h /
journalctl --disk-usage 2>/dev/null || true
du -sh /var/cache/apt/archives 2>/dev/null || true
if command -v docker >/dev/null; then
  docker system df 2>/dev/null || true
fi

echo
echo "=== apt clean ==="
apt-get clean

echo "=== journal (keep ~100M) ==="
journalctl --vacuum-size=100M

echo "=== docker prune (stopped containers, dangling images/networks/build cache; NO volumes) ==="
if command -v docker >/dev/null; then
  docker system prune -f
  docker builder prune -f 2>/dev/null || true
fi

echo
echo "=== AFTER ==="
df -h /
journalctl --disk-usage 2>/dev/null || true
du -sh /var/cache/apt/archives 2>/dev/null || true
if command -v docker >/dev/null; then
  docker system df 2>/dev/null || true
fi