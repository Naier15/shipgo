import path from "path";
import { loadEnvConfig } from "@next/env";

const projectRoot = process.cwd();
loadEnvConfig(path.join(projectRoot, "configs"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  allowedDevOrigins: ["*", "192.168.31.242", "172.20.10.4", "192.168.0.102"],
  env: {
    SERVER_URL: process.env.SERVER_URL,
  },
  turbopack: {},
};

export default nextConfig;
