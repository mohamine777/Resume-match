import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Linting is run separately via `npm run lint`.
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
