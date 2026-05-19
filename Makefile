env ?= dev
DC = docker compose --env-file=configs/.env \
	-f deployments/docker-compose.yml \
	-f deployments/docker-compose.$(env).yml

# Docker
init-data:
	mkdir -p configs/data/{elastic_data,grafana_data,loki_data,minio_data,pgadmin,prod_data,traefik}
	chown -R 1000:1000 configs/data/elastic_data
	chown -R 472:472 configs/data/grafana_data
	chown -R 10001:10001 configs/data/loki_data
	chown -R 5050:5050 configs/data/pgadmin

build:
	$(DC) up --build $(app)
build-d:
	$(DC) up --build -d $(app)
up:
	$(DC) up $(app)
start:
	$(DC) up -d $(app)
restart:
	$(DC) restart $(app)
stop:
	$(DC) stop $(app)

# Remote prod: switch branch, rebuild/restart, prune Docker cache
.PHONY: r
r:
	@:

ifeq ($(filter r,$(MAKECMDGOALS)),r)
deploy_restart := 1
endif

b ?=
app ?=
r ?=
deploy:
	@test -n "$(b)" || (echo "Usage: make deploy b=<branch> [app=<service>]" >&2; echo "       make deploy r b=<branch> [app=<service>]  # restart without rebuild" >&2; exit 1)
	@bash deployments/deploy.sh "$(b)" "$(app)" "$(if $(or $(filter 1,$(r)),$(deploy_restart)),1,)"

# Migrations
migrate:
	$(DC) exec back pipenv run alembic revision --autogenerate -m "$(m)"
upgrade:
	$(DC) exec back pipenv run alembic upgrade head
downgrade:
	$(DC) exec back pipenv run alembic downgrade -1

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
