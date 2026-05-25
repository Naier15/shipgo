FROM oven/bun:1 AS deps
WORKDIR /app
ENV PATH="/app/node_modules/.bin:${PATH}"
COPY /front/package.json /front/bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS dev
ENV NODE_ENV=development
ENV NEXT_TELEMETRY_DISABLED=1
ENV CHOKIDAR_USEPOLLING=true
EXPOSE 3000
ENTRYPOINT ["bun", "dev"]

FROM deps AS builder
COPY /front/ .
# TURNSTILE_SITE_KEY — публичный ключ виджета (не секрет), нужен только на этапе build.
ARG TURNSTILE_SITE_KEY
ARG NEXT_PUBLIC_API_URL=https://api.shipgo.ru
ARG NEXT_PUBLIC_SITE_URL=https://shipgo.ru
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_SENTRY_ENVIRONMENT=production
ARG SENTRY_ENABLED=false
ARG SENTRY_ORG
ARG SENTRY_PROJECT
ENV NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=secret,id=sentry_auth_token,required=false \
    export TURNSTILE_SITE_KEY="$TURNSTILE_SITE_KEY" && \
    export NEXT_PUBLIC_API_URL="$NEXT_PUBLIC_API_URL" && \
    export NEXT_PUBLIC_SITE_URL="$NEXT_PUBLIC_SITE_URL" && \
    export NEXT_PUBLIC_SENTRY_DSN="$NEXT_PUBLIC_SENTRY_DSN" && \
    export NEXT_PUBLIC_SENTRY_ENVIRONMENT="$NEXT_PUBLIC_SENTRY_ENVIRONMENT" && \
    export SENTRY_ENABLED="$SENTRY_ENABLED" && \
    export SENTRY_ORG="$SENTRY_ORG" && \
    export SENTRY_PROJECT="$SENTRY_PROJECT" && \
    if [ -f /run/secrets/sentry_auth_token ]; then \
      export SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token)"; \
    fi && \
    bun run build

FROM oven/bun:1 AS prod
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV PATH="/app/node_modules/.bin:${PATH}"
COPY /front/package.json /front/bun.lock ./
RUN bun install --frozen-lockfile --production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.mjs ./next.config.mjs
EXPOSE 3000
ENTRYPOINT ["bun", "start"]
