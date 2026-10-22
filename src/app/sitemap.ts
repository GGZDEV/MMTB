import type { MetadataRoute } from 'next'

import { getClient } from '@/lib/data'
import { SITE_URL } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getClient()
  const [prestations, themes, pages] = await Promise.all([
    payload.find({ collection: 'prestations', limit: 200, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'themes', limit: 200, select: { slug: true, updatedAt: true } }),
    payload.find({ collection: 'pages', limit: 200, select: { slug: true, updatedAt: true } }),
  ])
  const stat = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, priority })
  return [
    stat('/', 1),
    stat('/prestations', 0.9),
    stat('/seances-a-theme', 0.8),
    stat('/galerie', 0.8),
    stat('/faq', 0.5),
    ...prestations.docs.map((d) => ({ url: `${SITE_URL}/prestations/${d.slug}`, lastModified: d.updatedAt, priority: 0.8 })),
    ...themes.docs.map((d) => ({ url: `${SITE_URL}/seances-a-theme/${d.slug}`, lastModified: d.updatedAt, priority: 0.7 })),
    ...pages.docs.map((d) => ({ url: `${SITE_URL}/${d.slug}`, lastModified: d.updatedAt, priority: 0.2 })),
  ]
}
