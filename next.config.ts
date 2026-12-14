import type { NextConfig } from "next";

// GitHub Pages serves a project site under /<repository>. Set NEXT_PUBLIC_BASE_PATH="" for a custom domain.
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ??= "/ramadan-daily-tracker");

// Set once and inherited by build workers, so every bundle agrees on the service worker URL.
process.env.NEXT_PUBLIC_BUILD_ID ??= process.env.GITHUB_SHA || Date.now().toString(36);

const nextConfig: NextConfig = {
  // Plain files in `out/`: there is no server, so no headers(), redirects() or Cache Components.
  output: "export",
  basePath,
  // /today/ is today/index.html, and every page stays inside the service worker's scope.
  trailingSlash: true,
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
