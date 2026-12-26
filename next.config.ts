import type { NextConfig } from "next";

const imageKitEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;
const imageKitUrl = imageKitEndpoint ? new URL(imageKitEndpoint) : null;

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_Publishable_key,
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: imageKitUrl?.protocol === 'https:' ? [{ protocol: 'https', hostname: imageKitUrl.hostname }] : [],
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
