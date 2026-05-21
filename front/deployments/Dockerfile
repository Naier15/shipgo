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
ARG TURNSTILE_SITE_KEY
ARG NEXT_PUBLIC_API_URL=https://api.shipgo.ru
ARG NEXT_PUBLIC_SITE_URL=https://shipgo.ru
ENV TURNSTILE_SITE_KEY=$TURNSTILE_SITE_KEY
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build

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
