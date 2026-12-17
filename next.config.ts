import type { NextConfig } from "next";

const render = process.env.VERCEL === "1" ? "https://zuno-pedroigor.onrender.com" : "";
const nextConfig: NextConfig = {
  ...(render
    ? { env: { NEXT_PUBLIC_STUDIO_API_URL: "same-origin", NEXT_PUBLIC_SOCKET_ORIGIN: render } }
    : {}),
  async rewrites() {
    if (!render) return [];
    return ["auth", "profile", "rooms", "communities", "media/avatars", "health"].flatMap(
      (prefix) => [
        { source: "/" + prefix, destination: render + "/" + prefix },
        { source: "/" + prefix + "/:path+", destination: render + "/" + prefix + "/:path+" },
      ],
    );
  },
  distDir: process.env.ZUNO_BROWSER_QA === "true" ? ".next-qa" : ".next",
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
        ],
      },
    ];
  },
  poweredByHeader: false,
  output: "standalone",
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
