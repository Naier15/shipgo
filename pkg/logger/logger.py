import logging, os, sys

LOGS_PATH = 'logs/'

def create_logger():
    if not os.path.exists(LOGS_PATH):
        os.mkdir(LOGS_PATH)

    formatter = logging.Formatter('%(asctime)s -- %(levelname)s -- %(name)s -- %(message)s')
    logger = logging.getLogger()

    for handler in logger.handlers:
        logger.removeHandler(handler)

    logger.setLevel(logging.INFO)

    # Логи в файл
    file_handler = logging.FileHandler(
        filename=f'{LOGS_PATH}app.log',
        encoding='utf-8'
    )
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    # Логи в консоль
    console = logging.StreamHandler(sys.stdout)
    console.setFormatter(formatter)
    logger.addHandler(console)