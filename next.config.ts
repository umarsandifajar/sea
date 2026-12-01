import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
  cacheComponents: false,
  reactCompiler: false,
};

export default nextConfig;
