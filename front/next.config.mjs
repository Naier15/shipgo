import path from "path";
import { loadEnvConfig } from "@next/env";

const projectRoot = process.cwd();
loadEnvConfig(path.join(projectRoot, "configs"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  env: {
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY ?? "",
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
