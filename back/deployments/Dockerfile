FROM python:3.14-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpq5 \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir -U pip pipenv

COPY /back/Pipfile* ./

ARG DEV=false
RUN if [ "$DEV" = "true" ]; then pipenv sync --dev; else pipenv sync; fi

COPY /back/ ./

EXPOSE 8000
ENTRYPOINT ["pipenv", "run"]
