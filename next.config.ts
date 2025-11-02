import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep runtime flexible; route handlers use Node.js runtime for rate limiter memory in dev.
    // serverActions: already enabled in app router
  }
};

export default nextConfig;

