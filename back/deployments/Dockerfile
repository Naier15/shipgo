FROM python:3.14-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /app

RUN pip install -U pip pipenv

COPY /back/Pipfile* .

ARG DEV=false
RUN if [ "$DEV" = "true" ]; then pipenv sync --dev; else pipenv sync; fi

EXPOSE 8000
ENTRYPOINT ["pipenv", "run"]
