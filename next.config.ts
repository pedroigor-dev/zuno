import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.ZUNO_BROWSER_QA === "true" ? ".next-qa" : ".next",
  poweredByHeader: false,
  output: "standalone",
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
