import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  rewrites() {
    const origin = (process.env.API_ORIGIN || "http://127.0.0.1:8080").replace(
      /\/$/,
      "",
    );
    return ["/api/posts/:path*", "/api/rag/ask", "/api/agent/run"].map(
      (source) => ({ source, destination: origin + source }),
    );
  },
  experimental: {
    proxyTimeout: 120_000,
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
