import type { NextConfig } from "next";

// cacheComponents is off on purpose: with it on, GET route handlers and pages that
// read the in-memory/Upstash store would be prerendered at build and serve stale data.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
