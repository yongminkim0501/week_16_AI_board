import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  rewrites() {
    const origin = process.env.API_ORIGIN || "http://127.0.0.1:8080";
    return [
      {
        source: "/api/posts/:path*",
        destination: `${origin.replace(/\/$/, "")}/api/posts/:path*`,
      },
    ];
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
