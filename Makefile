up:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up $(app)

upd:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up -d $(app)

build:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up --build $(app)

down:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml down $(app)

migrate_in_docker:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run alembic revision --autogenerate -m "$(m)"

apply_in_docker:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run alembic upgrade head

migrate:
	alembic revision --autogenerate -m "$(m)"

apply:
	alembic upgrade head

reindex:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run python -m cmd.reindex

test:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run pytest -c /app/pyproject.toml tests/ -v -p no:debugging

coverage:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run pytest -c /app/pyproject.toml tests/ -p no:debugging --cov=internal --cov-report=term-missing
