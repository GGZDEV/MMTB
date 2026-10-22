import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import type { Photo, Prestation, Theme } from '@/payload-types'

export const getClient = cache(() => getPayload({ config }))

export const getSettings = cache(async () => (await getClient()).findGlobal({ slug: 'settings', depth: 1 }))
export const getHome = cache(async () => (await getClient()).findGlobal({ slug: 'home', depth: 1 }))
export const getFaq = cache(async () => (await getClient()).findGlobal({ slug: 'faq' }))

export const getPrestations = cache(async (onlyHome = false): Promise<Prestation[]> => {
  const res = await (await getClient()).find({
    collection: 'prestations',
    sort: '_order',
    limit: 100,
    depth: 1,
    where: onlyHome ? { showOnHome: { equals: true } } : undefined,
  })
  return res.docs
})

export const getPrestation = cache(async (slug: string) => {
  const res = await (await getClient()).find({
    collection: 'prestations',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return res.docs[0] ?? null
})

export const getThemes = cache(async (): Promise<Theme[]> => {
  const res = await (await getClient()).find({ collection: 'themes', sort: '_order', limit: 100, depth: 1 })
  return res.docs
})

export const getTheme = cache(async (slug: string) => {
  const res = await (await getClient()).find({
    collection: 'themes',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return res.docs[0] ?? null
})

/** La séance à thème mise en avant aujourd'hui (dates de début et fin incluses), s'il y en a une. */
export const getActiveTheme = cache(async (): Promise<Theme | null> => {
  const now = Date.now()
  const themes = await getThemes()
  return (
    themes.find((t) => {
      if (!t.promoStart || !t.promoEnd) return false
      const start = new Date(t.promoStart)
      start.setHours(0, 0, 0, 0)
      const end = new Date(t.promoEnd)
      end.setHours(23, 59, 59, 999)
      return start.getTime() <= now && now <= end.getTime()
    }) ?? null
  )
})

export const getPhotos = cache(async (featuredOnly = false): Promise<Photo[]> => {
  const res = await (await getClient()).find({
    collection: 'photos',
    sort: '_order',
    limit: featuredOnly ? 6 : 500,
    depth: 1,
    where: featuredOnly ? { featured: { equals: true } } : undefined,
  })
  return res.docs
})

export const getTestimonials = cache(async () => {
  const res = await (await getClient()).find({
    collection: 'testimonials',
    sort: '_order',
    limit: 12,
    where: { published: { equals: true } },
  })
  return res.docs
})

export const getPage = cache(async (slug: string) => {
  const res = await (await getClient()).find({ collection: 'pages', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  return res.docs[0] ?? null
})

export const getFooterPages = cache(async () => {
  const res = await (await getClient()).find({
    collection: 'pages',
    where: { inFooter: { equals: true } },
    sort: 'title',
    limit: 10,
    select: { title: true, slug: true },
  })
  return res.docs
})
