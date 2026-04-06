import pkgutil, importlib
from fastapi import FastAPI


def add_routes(app: FastAPI):
    for _, module_name, _ in pkgutil.iter_modules(__path__):
        module = importlib.import_module(f'{__package__}.{module_name}')
        for key, router in module.__dict__.items():
            if key.find('router') == -1:
                continue
            app.include_router(router)