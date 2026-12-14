import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Image Docker légère : le serveur et les seuls modules utilisés (voir Dockerfile), pas tout node_modules.
  output: 'standalone',
  // Mode dev seulement : adresses du réseau local autorisées à ouvrir le site (téléphone, tablette…).
  // Sans ça, Next bloque le JavaScript du mode dev et /admin reste blanc. Voir « npm run dev:reseau ».
  allowedDevOrigins: [
    ...(process.env.DEV_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    '192.168.*.*',
    '10.*.*.*',
    '*.local',
  ],
  images: {
    // WebP seulement : l'AVIF est bien plus long à fabriquer et gourmand en mémoire pour un gain faible.
    formats: ['image/webp'],
    // Qualité des photos affichées. Next 16 n'autorise que 75 par défaut : trop compressé pour un studio photo.
    // 75 reste pour les petites vignettes (Instagram), 90 pour les photos du site (voir components/Photo.tsx).
    qualities: [75, 90],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/logo.png',
      },
    ],
  },
  // Galeries privées des clients : jamais indexées, jamais d'adresse transmise à un autre site, pas d'intégration en iframe.
  async headers() {
    return [
      {
        source: '/galerie/:token/:chemin*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]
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
