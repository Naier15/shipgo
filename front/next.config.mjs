import path from "path";
import { loadEnvConfig } from "@next/env";

const projectRoot = process.cwd();
loadEnvConfig(path.join(projectRoot, "configs"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  cacheComponents: true,
  allowedDevOrigins: ["*"],
  turbopack: {},
};

export default nextConfig;
