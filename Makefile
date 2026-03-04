up:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up

upd:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up -d

build:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml up --build

down:
	docker compose --env-file=configs/.env -f deployments/docker-compose.yml down

prod:
	docker compose --env-file=configs/.env.prod -f deployments/docker-compose.yml up server --build

migrate:
	alembic revision --autogenerate -m "$(m)"