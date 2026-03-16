from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from internal.middleware.auth import AuthMiddleware
from internal.routes.root import router as root_router
from internal.routes.auth import router_v1 as auth_router
from internal.routers.orders import router_v1 as orders_router
from internal.routers.categories import router_v1 as categories_router
from pkg.logger.logger import create_logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("App started")
    create_logger()
    
    yield
    
    print("App stopped")


def create_app() -> FastAPI:
    app = FastAPI(
        title='Shipgo', 
        version='1.0',
        lifespan=lifespan
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=['*'],
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'PATCH'],
        allow_headers=['*'],
    )
    # app.add_middleware(AuthMiddleware)

    app.include_router(root_router)
    app.include_router(auth_router)
    app.include_router(orders_router)
    app.include_router(categories_router)
    return app