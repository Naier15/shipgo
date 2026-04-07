env ?= dev
DC = docker compose --env-file=configs/.env \
	-f deployments/docker-compose.yml \
	-f deployments/docker-compose.$(env).yml

build:
	$(DC) up --build $(app)

up:
	$(DC) up $(app)

start:
	$(DC) up -d $(app)

stop:
	$(DC) stop $(app)

migrate:
	$(DC) exec back pipenv run alembic revision --autogenerate -m "$(m)"

apply:
	$(DC) exec back pipenv run alembic upgrade head

reindex:
	$(DC) exec back pipenv run python -m cmd.reindex

test:
	$(DC) exec back pipenv run pytest -c /app/pyproject.toml tests/ -v -p no:debugging

coverage:
	$(DC) exec back pipenv run pytest -c /app/pyproject.toml tests/ -p no:debugging --cov=internal --cov-report=term-missing
