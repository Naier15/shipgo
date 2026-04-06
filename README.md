<h2 align="center">SHIPGO</h2>
<h4 align="center">сервис услуг по обслуживанию и ремонту судов</h4>
</br></br>


## Запуск сервисов в режиме разработки:
- `make up app="postgres-dev pgadmin minio elastic back_dev front_dev"` - можно убрать из переменной app сервис, который в данный момент не нужен

## Запуск приложения в продакшне:
- `make upd app="postgres-prod pgadmin minio elastic back_prod front_prod"`


</br></br></br>
## Дополнительные материалы:
[Об архитектура проекта. DDD](docs/architecture.md)