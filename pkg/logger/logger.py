import logging


def create_logger():
    logging.basicConfig(
        filename=f'./logs/main.log',
        level=logging.INFO, 
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        encoding='utf-8'
    )