FROM python:3.14
ENV PYTHONUNBUFFERED=1
WORKDIR /app

RUN pip install -U pip
RUN pip install pipenv

COPY Pipfile* .
RUN pipenv sync

EXPOSE 8000

ENTRYPOINT ["pipenv", "run"]