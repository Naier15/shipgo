env ?= dev
DC = docker compose --env-file=configs/.env \
	-f infra/docker-compose.yml \
	-f infra/docker-compose.$(env).yml

# Docker
init-data:
	mkdir -p configs/data/{elastic_data,grafana_data,loki_data,minio_data,pgadmin,prod_data,prometheus_data,traefik}
	chown -R 1000:1000 configs/data/elastic_data
	chown -R 472:472 configs/data/grafana_data
	chown -R 10001:10001 configs/data/loki_data
	chown -R 65534:65534 configs/data/prometheus_data
	chown -R 5050:5050 configs/data/pgadmin

build:
	$(DC) up --build $(app)
build-d:
	$(DC) up --build -d --remove-orphans $(app)
build-no-cache:
	docker builder prune -af
	$(DC) up --build -d --force-recreate --remove-orphans $(app)
up:
	$(DC) up $(app)
start:
	$(DC) up -d $(app)
restart:
	$(DC) restart $(app)
stop:
	$(DC) stop $(app)

run-test:
	$(DC) up app='postgres pgadmin minio elastic back front'

b ?=
app ?=
clean ?=
m ?=
.PHONY: deploy clean migrate-if-needed ensure-alembic-versions

# Optional flag goal: make deploy clean b=<branch>
clean:
	@:

deploy:
	@test -n "$(b)" || (echo "Usage: make deploy b=<branch> [app=<service>]" >&2; echo "       make deploy clean b=<branch> [app=<service>]  # rebuild without cache" >&2; echo "       Multiple services: app=front,back" >&2; exit 1)
	@bash infra/deploy.sh "$(b)" "$(app)" "$(if $(or $(filter clean,$(MAKECMDGOALS)),$(clean)),1,)"

# Migrations
migrate:
	@test -n "$(m)" || (echo "Usage: make migrate m=<message>" >&2; exit 1)
	$(DC) exec -T back pipenv run alembic revision --autogenerate -m "$(m)"

upgrade:
	$(DC) exec -T back pipenv run alembic upgrade head

downgrade:
	$(DC) exec -T back pipenv run alembic downgrade -1

# Если на хосте ещё нет versions — взять baseline из собранного образа (один раз).
ensure-alembic-versions:
	@mkdir -p back/pkg/alembic/versions
	@if ! ls back/pkg/alembic/versions/*.py >/dev/null 2>&1; then \
		echo "==> host alembic versions empty, seeding from back image"; \
		img=$$($(DC) images -q back | head -n1); \
		test -n "$$img" || (echo "back image not found; run build first" >&2; exit 1); \
		cid=$$(docker create "$$img"); \
		docker cp "$$cid:/app/pkg/alembic/versions/." ./back/pkg/alembic/versions/; \
		docker rm "$$cid" >/dev/null; \
	fi

# Каждое окружение само: upgrade → check → при drift autogenerate + upgrade.
# m по умолчанию = текущая дата. Без копирования в git и без лишней пересборки.
migrate-if-needed: ensure-alembic-versions
	@msg="$(if $(strip $(m)),$(m),$(shell date +%Y-%m-%d))"; \
	echo "==> apply pending migrations"; \
	$(DC) exec -T back pipenv run alembic upgrade head; \
	echo "==> check models vs database"; \
	if $(DC) exec -T back pipenv run alembic check; then \
		echo "==> no schema changes, skip migrate"; \
	else \
		echo "==> schema changes detected, creating migration '$$msg'"; \
		$(DC) exec -T back pipenv run alembic revision --autogenerate -m "$$msg"; \
		$(DC) exec -T back pipenv run alembic upgrade head; \
	fi

# Elasticsearch
reindex:
	$(DC) exec back pipenv run python -m cmd.reindex

# Categories (seed)
categories:
	$(DC) exec back pipenv run python -m cmd.categories

# Back
test:
	$(DC) exec back pipenv run pytest -c /app/pyproject.toml tests/ -v -p no:debugging
coverage:
	$(DC) exec back pipenv run pytest -c /app/pyproject.toml tests/ -p no:debugging --cov=internal --cov-report=term-missing
