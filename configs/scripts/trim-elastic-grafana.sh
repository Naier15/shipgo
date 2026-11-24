#!/bin/bash
set -eu
cd /home/configs/data

echo sizes before
du -sh elastic_data grafana_data loki_data prometheus_data

echo grafana caches
rm -rf grafana_data/png grafana_data/pdf grafana_data/csv
mkdir -p grafana_data/png

echo elasticsearch indices
docker exec elastic curl -sf http://127.0.0.1:9200/_cat/indices || true
docker exec elastic curl -sf -XPOST http://127.0.0.1:9200/_cache/clear || true

echo sizes after
du -sh elastic_data grafana_data loki_data prometheus_data
df -h /
