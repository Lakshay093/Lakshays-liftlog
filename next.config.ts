import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Hide the Next.js dev indicator (N symbol in bottom-left)
  devIndicators: false,
  // Suppress Prisma warnings in edge runtime
  serverExternalPackages: ['@prisma/client', 'prisma'],
}

export default nextConfig
