import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Mode dev seulement : adresses du réseau local autorisées à ouvrir le site (téléphone, tablette…).
  // Sans ça, Next bloque le JavaScript du mode dev et /admin reste blanc. Voir « npm run dev:reseau ».
  allowedDevOrigins: [
    ...(process.env.DEV_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    '192.168.*.*',
    '10.*.*.*',
    '*.local',
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/logo.png',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
