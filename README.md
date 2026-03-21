## Серверное приложение для сайт Shipgo.ru

[Архитектура проекта](docs/architecture.md)

---

## Запуск приложения в режиме разработки
- `make up app="postgres-dev pgadmin minio dev"` - можете убрать из переменной app сервис, который вам не нужен

## Запуск приложения в продакшне
- `make upd app="postgres-prod minio elastic prod"`