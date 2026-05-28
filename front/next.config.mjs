import path from "path";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import nextEnv from "@next/env";
import { withSentryConfig } from "@sentry/nextjs";

const { loadEnvConfig } = nextEnv;

// Всегда configs/ рядом с корнем репозитория (на уровень выше front/), не от cwd —
// иначе при `cd front && bun dev` путь был бы front/configs и .env не подхватился бы.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnvConfig(path.join(__dirname, "..", "configs"));

const packageJson = JSON.parse(
  readFileSync(path.join(__dirname, "package.json"), "utf8"),
);
const appRelease = `${packageJson.name}@${packageJson.version}`;

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactCompiler: true,
  cacheComponents: true,
  env: {
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY ?? "",
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "",
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? "",
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN ?? "",
    NEXT_PUBLIC_SENTRY_ENVIRONMENT:
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? "",
    SENTRY_ENABLED: process.env.SENTRY_ENABLED ?? "false",
    SITE_URL: process.env.SITE_URL ?? "",
  },
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.31.242",
    "172.20.10.4",
    "172.20.10.2",
  ],
  turbopack: {},
};

const sentryEnabled = process.env.SENTRY_ENABLED === "true";

export default sentryEnabled
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      release: { name: appRelease },
      silent: !process.env.CI,
      widenClientFileUpload: true,
      hideSourceMaps: true,
      disableLogger: true,
    })
  : nextConfig;
