import type { Metadata } from 'next'

import type { Media } from '@/payload-types'

import { getSettings } from './data'
import { SITE_NAME, SITE_URL } from './site'

type Meta = { title?: string | null; description?: string | null; image?: number | Media | null } | null | undefined

const ogImage = (m?: number | Media | null) => {
  if (!m || typeof m !== 'object') return undefined
  const url = m.sizes?.og?.url || m.url
  return url ? [{ url: url.startsWith('http') ? url : `${SITE_URL}${url}`, alt: m.alt }] : undefined
}

/** Construit les balises SEO d'une page, avec repli sur les réglages généraux du site. */
export async function buildMetadata({
  title,
  description,
  path,
  meta,
  image,
}: {
  title?: string | null
  description?: string | null
  path: string
  meta?: Meta
  image?: number | Media | null
}): Promise<Metadata> {
  const settings = await getSettings()
  const finalTitle = meta?.title || (title ? `${title} — ${SITE_NAME}` : settings.siteTitle || SITE_NAME)
  const finalDesc = meta?.description || description || settings.siteDescription || undefined
  const images = ogImage(meta?.image) ?? ogImage(image) ?? ogImage(settings.shareImage)
  return {
    title: { absolute: finalTitle },
    description: finalDesc,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: SITE_NAME,
      url: path,
      title: finalTitle,
      description: finalDesc,
      images,
    },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: finalTitle, description: finalDesc },
  }
}
