import type { GalleryItem } from '@/components/Gallery'
import type { Photo, Prestation } from '@/payload-types'

import { cadrageDe, styleImage } from './cadrage'
import { mediaSrc, toneAt } from './site'

export const SEASONAL = 'Saisonnier'

const categoryOf = (p: Photo): string | null => {
  if (p.theme) return SEASONAL
  if (p.prestation && typeof p.prestation === 'object') return p.prestation.title
  return null
}

/** `cadrages` (accueil) : cadrage de chaque photo, clé « photos-<id> ». `edition` : emplacements cliquables. */
export function toGalleryItems(photos: Photo[], cadrages?: unknown, edition = false): GalleryItem[] {
  return photos.map((p, i) => {
    const img = typeof p.image === 'object' ? p.image : null
    return {
      id: p.id,
      src: mediaSrc(img, 'large'),
      full: mediaSrc(img, 'large'),
      alt: img?.alt || p.caption || 'Photo',
      caption: p.caption,
      category: categoryOf(p),
      tall: Boolean(p.tall),
      focal: `${img?.focalX ?? 50}% ${img?.focalY ?? 50}%`,
      tone: toneAt(i),
      placeholder: `[PHOTO : ${p.caption ?? 'galerie'}]`,
      imgStyle: cadrages ? styleImage(cadrageDe(cadrages, `photos-${p.id}`), img?.focalX, img?.focalY) : undefined,
      slot: edition ? `photos-${p.id}` : undefined,
      mediaId: img?.id,
    }
  })
}

/**
 * Deux photos pour raconter une séance sur l'accueil : deux images de la même prestation (ou du même
 * thème) si possible, en évitant celles déjà affichées dans la galerie de l'accueil.
 */
export function photosRecit(photos: Photo[]): { photos: Photo[]; seance: string | null } {
  const triees = [...photos].sort((a, b) => Number(Boolean(a.featured)) - Number(Boolean(b.featured)))
  const nom = (p: Photo) => {
    const lien = p.theme || p.prestation
    return lien && typeof lien === 'object' ? lien.title : null
  }
  for (const p of triees) {
    const seance = nom(p)
    const memes = seance ? triees.filter((x) => nom(x) === seance) : []
    if (memes.length >= 2) return { photos: memes.slice(0, 2), seance }
  }
  return { photos: triees.slice(0, 2), seance: null }
}

/** Filtres : les prestations (dans l'ordre du back-office) qui ont au moins une photo, puis « Saisonnier ». */
export function galleryCategories(items: GalleryItem[], prestations: Prestation[]): string[] {
  const used = new Set(items.map((i) => i.category).filter(Boolean))
  const cats = prestations.map((p) => p.title).filter((t) => used.has(t))
  if (used.has(SEASONAL)) cats.push(SEASONAL)
  return cats
}

/** Mosaïque de la maquette, utilisée tant qu'aucune photo n'est cochée « Sur l'accueil ». */
export const DEMO_GALLERY: GalleryItem[] = [
  { id: 'd1', alt: '', tone: '#3A2A21', tall: true, placeholder: '[PHOTO : grossesse]', category: 'Grossesse' },
  { id: 'd2', alt: '', tone: '#2C211B', placeholder: '[PHOTO : naissance]', category: 'Naissance' },
  { id: 'd3', alt: '', tone: '#4A3427', tall: true, placeholder: '[PHOTO : bain de lait]', category: 'Bain de lait' },
  { id: 'd4', alt: '', tone: '#33261F', placeholder: '[PHOTO : smash the cake]', category: 'Smash the cake' },
  { id: 'd5', alt: '', tone: '#402E24', placeholder: '[PHOTO : enfant en forêt]', category: 'Enfant' },
  { id: 'd6', alt: '', tone: '#2C211B', placeholder: '[PHOTO : bébé]', category: 'Bébé' },
]
