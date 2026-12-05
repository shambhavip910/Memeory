import type { NextConfig } from "next";

// Admin meme uploads live in Cloudflare R2 when it's configured. next/image
// only shows remote images from addresses we allow, so allow our bucket's
// public URL (e.g. https://pub-xxxx.r2.dev).
const r2PublicUrl = process.env.R2_PUBLIC_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: r2PublicUrl ? [new URL(`${r2PublicUrl.replace(/\/$/, "")}/**`)] : [],
  },
  experimental: {
    serverActions: {
      // Server Actions accept 1 MB by default. Meme uploads can be up to 4 MB,
      // plus a little room for the other form fields.
      bodySizeLimit: "5mb",
    },
  },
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
