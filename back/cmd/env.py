"""Общий поиск `configs/.env` для скриптов `python -m cmd.*` (Docker, локально из корня репозитория, cwd)."""

from __future__ import annotations

import os


def resolve_configs_env_path() -> str:
    """
    Возвращает путь к первому существующему файлу из списка кандидатов.

    Порядок:
    1. `/configs/.env` — типичный mount в Docker Compose (`../configs:/configs`).
    2. `<корень репозитория>/configs/.env` — относительно расположения `cmd/env.py` (два уровня вверх от `back/cmd/`).
    3. `configs/.env` — относительно текущей рабочей директории (запуск из корня mono-repo).
    """
    here = os.path.dirname(os.path.abspath(__file__))
    repo_configs = os.path.join(here, "..", "..", "configs", ".env")
    repo_configs = os.path.abspath(repo_configs)

    candidates = [
        "/configs/.env",
        repo_configs,
        "configs/.env",
    ]
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(
        "Не найден configs/.env. Ожидается один из путей: "
        + ", ".join(candidates),
    )
