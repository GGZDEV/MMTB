import { DEMO_GALLERY } from '@/lib/gallery'
import { adminConnecte } from '@/lib/galeries/admin'
import { lireCadrage } from '@/lib/cadrage'

/**
 * Mode édition des photos de l'accueil (réservé aux comptes connectés).
 * POST { action: 'placer', slot, mediaId } : met une photo de la bibliothèque dans un cadre.
 * POST { action: 'retirer', slot } : vide le cadre.
 * POST { action: 'cadrer', slot, cadrage: { x, y, zoom } } : règle la position et le zoom.
 *
 * Emplacements : hero-0…3 (mosaïque du haut), about (portrait), prestations-<id>, themes-<id>,
 * photos-<id> (photo de la galerie de l'accueil), accueil-galerie-<n> (cadre vide de la galerie).
 */

type Corps = { action?: string; slot?: string; mediaId?: number | null; cadrage?: unknown }

const erreur = (message: string, status = 400) => Response.json({ erreur: message }, { status })

export async function POST(req: Request) {
  const { payload, ok } = await adminConnecte(req)
  if (!ok) return erreur('Connexion requise.', 401)
  const corps = (await req.json().catch(() => ({}))) as Corps
  const slot = String(corps.slot ?? '')
  const action = corps.action

  const home = await payload.findGlobal({ slug: 'home', depth: 0 })
  const cadrages = { ...((home.cadrages as Record<string, unknown> | null) ?? {}) }
  const majCadrages = (data: Record<string, unknown> = {}) =>
    payload.updateGlobal({ slug: 'home', data: { ...data, cadrages }, depth: 0 })

  if (action === 'cadrer') {
    const c = lireCadrage(corps.cadrage)
    if (!c) return erreur('Cadrage invalide.')
    cadrages[slot] = { x: Math.round(c.x * 10) / 10, y: Math.round(c.y * 10) / 10, zoom: Math.round(c.zoom * 100) / 100 }
    await majCadrages()
    return Response.json({ ok: true })
  }

  if (action !== 'placer' && action !== 'retirer') return erreur('Action inconnue.')

  let media: number | null = null
  if (action === 'placer') {
    media = Number(corps.mediaId)
    const existe = await payload.findByID({ collection: 'media', id: media, depth: 0 }).catch(() => null)
    if (!existe) return erreur('Photo introuvable.', 404)
  }
  // Nouvelle photo dans le cadre : on repart du cadrage par défaut.
  delete cadrages[slot]

  const m = /^(hero|prestations|themes|photos|accueil-galerie)-(\d+)$/.exec(slot)
  const [, type, n] = m ?? [null, slot, '']
  const id = Number(n)

  switch (type) {
    case 'hero': {
      if (id > 3) return erreur('Emplacement inconnu.')
      const images = (home.heroImages ?? []).map((h) => ({ image: typeof h.image === 'object' ? (h.image?.id ?? null) : (h.image ?? null) }))
      while (images.length <= id) images.push({ image: null })
      images[id] = { image: media }
      // On enlève les cadres vides en fin de liste.
      while (images.length && !images[images.length - 1].image) images.pop()
      await majCadrages({ heroImages: images })
      break
    }
    case 'about':
      await majCadrages({ aboutPhoto: media })
      break
    case 'prestations':
    case 'themes':
      await payload.update({ collection: type, id, data: { image: media }, depth: 0 })
      await majCadrages()
      break
    case 'photos':
      // Retirer = ne plus montrer sur l'accueil (la photo reste dans la galerie complète).
      await payload.update({ collection: 'photos', id, data: media ? { image: media } : { featured: false }, depth: 0 })
      await majCadrages()
      break
    case 'accueil-galerie': {
      if (!media) return Response.json({ ok: true })
      const media_ = await payload.findByID({ collection: 'media', id: media, depth: 0 })
      await payload.create({
        collection: 'photos',
        data: { image: media, featured: true, tall: Boolean(DEMO_GALLERY[id]?.tall), caption: media_.alt },
        depth: 0,
      })
      break
    }
    default:
      return erreur('Emplacement inconnu.')
  }
  return Response.json({ ok: true })
}
