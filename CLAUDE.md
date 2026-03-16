# ShipGo API
Backend for shipgo.ru — a Russian logistics/shipping platform.

## Architecture

A request flows through these layers in order:

1. **`internal/routes`** — mounts routers onto the FastAPI app. No logic here.
2. **`internal/routers`** — receives the HTTP request, validates input via DTOs, calls the appropriate service, returns the response. No business logic, no DB access.
3. **`internal/services`** — owns the business logic. Decides *what happens*. Calls adapters to read/write data, works with domain entities, commits transactions.
4. **`internal/adapters`** — translates between services and the outside world. Wraps DB queries (SQLAlchemy), external APIs, or `pkg` modules. Uses `flush()`, never `commit()`. Extend `BaseCRUD` when possible.
5. **`internal/models`** — SQLAlchemy ORM definitions only. No logic. Schema changes go through Alembic migrations.

Supporting layers (not part of the request flow):
- **`internal/domain`** — business entities, custom errors, pure logic (e.g. JWT, password hashing).
- **`internal/dto`** — Pydantic schemas used to pass structured data between layers instead of long argument lists.
- **`pkg`** — reusable utilities independent of this app (logger, redis, metrics, etc.).

## Infrastructure
Docker Compose services (`deployments/docker-compose.yml`):
- **postgres-dev** — PostgreSQL 15.3, port `5432`. Data persisted in `configs/db-data/`.
- **pgadmin** — pgAdmin4, port `8001`. For DB inspection in dev.
- **server** — Python 3.14 + pipenv, port `8000`. Mounts project root as `/app` (hot reload in dev).

Config files live in `configs/` (git-ignored). Dev uses `configs/.env`, prod uses `configs/.env.prod`.

Commands:
```bash
make up                      # start all services (dev)
make upd                     # detached
make down                    # stop all
make prod                    # start server only with prod env
make migrate m="description" # generate Alembic migration (runs inside server container)
make apply                   # apply migrations (runs inside server container)
```

## Conventions
- All DB operations must be async
- `session.commit()` only in usecases/services — adapters use `flush()` only
- Routes always use DTOs, never ORM models directly
- Services don't depend on concrete DB implementations
- `logger = logging.getLogger(__name__)` at module level
