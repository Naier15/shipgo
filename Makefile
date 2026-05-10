env ?= dev
DC = docker compose --env-file=configs/.env \
	-f deployments/docker-compose.yml \
	-f deployments/docker-compose.$(env).yml

# Docker
build:
	$(DC) up --build $(app)
up:
	$(DC) up $(app)
start:
	$(DC) up -d $(app)
stop:
	$(DC) stop $(app)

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
