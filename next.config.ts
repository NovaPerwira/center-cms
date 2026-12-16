import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets other devices on the local network open the dev server (Next blocks cross-origin dev requests by default).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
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
