import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output for Docker
  output: 'standalone',

  // Externalize specific packages on the server to reduce bundle size
  serverExternalPackages: ['@prisma/client', 'prisma'],
};

export default nextConfig;
