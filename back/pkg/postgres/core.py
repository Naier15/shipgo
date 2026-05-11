from collections.abc import AsyncGenerator
from time import perf_counter

from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from pkg.metrics import observe_db_query_seconds

_registered_db_metric_engines: set[int] = set()


def _register_db_query_metrics(engine) -> None:
    sync = engine.sync_engine
    key = id(sync)
    if key in _registered_db_metric_engines:
        return
    _registered_db_metric_engines.add(key)

    @event.listens_for(sync, "before_cursor_execute")
    def _before_cursor_execute(conn, _cursor, _statement, _parameters, _context, _executemany):
        conn.info.setdefault("shipgo_query_start", []).append(perf_counter())

    @event.listens_for(sync, "after_cursor_execute")
    def _after_cursor_execute(conn, _cursor, _statement, _parameters, _context, _executemany):
        starts: list[float] = conn.info.get("shipgo_query_start") or []
        if not starts:
            return
        t0 = starts.pop()
        observe_db_query_seconds(perf_counter() - t0)

    @event.listens_for(sync, "handle_error")
    def _handle_error(conn, _cursor, _statement, _parameters, _context, _is_disconnect):
        starts: list[float] = conn.info.get("shipgo_query_start") or []
        if starts:
            starts.pop()


class Postgres:
    engine = None
    session_factory = None

    @classmethod
    def configure(cls, url: str) -> None:
        cls.engine = create_async_engine(url, echo=False)
        _register_db_query_metrics(cls.engine)
        cls.session_factory = async_sessionmaker(
            cls.engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
        )

    @classmethod
    async def close(cls) -> None:
        if cls.engine is not None:
            await cls.engine.dispose()
            cls.engine = None
            cls.session_factory = None


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    if Postgres.session_factory is None:
        raise RuntimeError("Database is not initialized. Call Database.configure() on startup")
    async with Postgres.session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
