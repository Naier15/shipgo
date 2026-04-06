<h2 align="center">SHIPGO</h2>
<h4 align="center">сервис услуг по обслуживанию и ремонту судов</h4>
</br></br>


## Запуск

```bash
make up           # dev (по умолчанию)
make up ENV=prod  # прод
```

Запуск в фоне:
```bash
make start
make start ENV=prod
```

Пересборка образов:
```bash
make build
make build ENV=prod
```

Остановка:
```bash
make stop         # остановить контейнеры
make stop ENV=prod
```

## Миграции

```bash
make migrate m="описание"   # создать миграцию
make apply                  # применить миграции
```

## Прочее

```bash
make reindex      # переиндексировать сервисы в Elasticsearch
make test         # запустить тесты
make coverage     # запустить тесты с отчётом покрытия
```

</br></br></br>
## Дополнительные материалы:
[Об архитектура проекта. DDD](docs/architecture.md)
