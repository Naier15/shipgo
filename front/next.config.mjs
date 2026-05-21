import path from "path";
import { fileURLToPath } from "url";
import { loadEnvConfig } from "@next/env";

// Всегда configs/ рядом с корнем репозитория (на уровень выше front/), не от cwd —
// иначе при `cd front && bun dev` путь был бы front/configs и .env не подхватился бы.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnvConfig(path.join(__dirname, "..", "configs"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  env: {
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY ?? "",
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "",
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? "",
    SITE_URL: process.env.SITE_URL ?? "",
  },
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.31.242",
    "172.20.10.4",
  ],
  turbopack: {},
};

export default nextConfig;
