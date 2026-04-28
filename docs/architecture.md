# Архитектура проекта Shipgo

Документ описывает актуальную структуру репозитория и роли основных слоев backend/frontend.

## Структура репозитория

```text
.
├── back/          # backend (FastAPI)
├── front/         # frontend (Next.js)
├── configs/       # конфиги
├── deployments/   # docker-compose файлы
├── docs/          # документация
└── Makefile       # управление проектом
```

## Backend (`back/`)

### Ключевые директории

```text
back
├── cmd/           # точки входа (API, утилиты)
├── internal/
│   ├── routers/   # HTTP-роуты FastAPI
│   ├── usecases/  # бизнес-логика приложения
│   ├── adapters/  # доступ к данным и внешним сервисам
│   ├── dto/       # схемы ввода/вывода (Pydantic)
│   ├── models/    # ORM-модели БД (SQLAlchemy)
│   ├── auth/      # auth-домен (dto/domain/usecases)
│   ├── middleware/# middleware (например, авторизация)
│   └── core/      # создание app, конфигурация, DI-контекст
├── pkg/           # интеграции/клиенты (postgres, minio, elastic, logger)
├── tests/         # unit/integration tests по usecases
└── deployments/   # Dockerfile backend
```

### Роли слоев

- `routers` принимают HTTP-запросы, валидируют вход и вызывают `usecases`.
- `usecases` содержат бизнес-правила и оркестрируют сценарии.
- `adapters` изолируют детали хранения и внешних систем.
- `models` описывают структуру таблиц и связи БД.
- `dto` фиксируют контракт данных между слоями и API.
- `pkg` инкапсулирует инфраструктурные клиенты и переиспользуемые обертки.

### Поток выполнения backend

```text
HTTP request
  -> router
  -> usecase
  -> adapter
  -> model / external service (Postgres, MinIO, Elastic)
  -> dto response
```

## Frontend (`front/`)

### Ключевые директории

```text
front/src
├── app/           # App Router страницы и layout
├── components/    # UI-компоненты бизнес-домена
├── hooks/         # hooks с бизнес-поведением
├── lib/           # API-клиент и вспомогательные функции
├── store/         # клиентское состояние
├── dto/           # типы и контракты данных для UI
└── ui/            # базовые переиспользуемые UI-элементы
```

## Архитектурные принципы

- Бизнес-логика backend находится в `usecases`, а не в `routers`.
- Роуты и UI-слой работают через DTO/контракты, без прямого доступа к инфраструктуре.
- Внешние зависимости (БД, object storage, поиск) инкапсулируются в `adapters`/`pkg`.
- Точки входа (`back/cmd`) и инфраструктура (`deployments`, `configs`) отделены от доменной логики.