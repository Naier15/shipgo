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
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml exec back_dev pipenv run python -m scripts.reindex
