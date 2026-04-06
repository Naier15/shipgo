from pathlib import Path
import logging, os, sys


class Logger:
    @classmethod
    def configure(cls, filename: str):
        path = str(Path(filename).parent) + '/'
        if not os.path.exists(path):
            os.mkdir(path)

        formatter = logging.Formatter('%(asctime)s -- %(levelname)s -- %(name)s -- %(message)s')
        logger = logging.getLogger()

        for handler in logger.handlers:
            logger.removeHandler(handler)

        logger.setLevel(logging.INFO)

        # Логи в файл
        file_handler = logging.FileHandler(
            filename=f'{filename}',
            encoding='utf-8'
        )
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

        # Логи в консоль
        console = logging.StreamHandler(sys.stdout)
        console.setFormatter(formatter)
        logger.addHandler(console)