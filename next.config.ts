import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.GITHUB_PAGES_BUILD === "true" ? {
    output: "export" as const,
    basePath: "/robpress",
    images: { unoptimized: true },
  } : {}),
  /* config options here */
  cacheComponents: process.env.GITHUB_PAGES_BUILD !== "true",
  partialPrefetching: process.env.GITHUB_PAGES_BUILD !== "true",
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
