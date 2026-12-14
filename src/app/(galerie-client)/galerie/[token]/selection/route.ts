import { controlerAcces, estVerrouillee, json, photosDeLaSeance, recapitulatif } from '@/lib/galeries/acces'
import { trop } from '@/lib/galeries/limite'

/**
 * Coche / décoche des photos en supplément (tant que la sélection n'est pas validée).
 * Corps : { photoId, selectionnee } pour une photo, ou { photoIds: [...], selectionnee } (« tout sélectionner »).
 */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const refus = trop(req, 'action')
  if (refus) return refus
  const { token } = await params
  const acces = await controlerAcces(req, token)
  if (acces instanceof Response) return acces
  const { payload, seance } = acces
  if (estVerrouillee(seance)) return json({ erreur: 'La sélection est déjà validée.' }, 409)

  const corps = (await req.json().catch(() => ({}))) as { photoId?: number; photoIds?: unknown; selectionnee?: boolean }
  const demandees = Array.isArray(corps.photoIds) ? corps.photoIds.map(Number) : [Number(corps.photoId)]
  const valeur = Boolean(corps.selectionnee)
  const photos = await photosDeLaSeance(payload, seance.id)
  const cibles = photos.filter((p) => demandees.includes(p.id))
  if (cibles.length !== new Set(demandees).size) return json({ erreur: 'Photo introuvable.' }, 404)
  if (cibles.some((p) => p.offerte)) return json({ erreur: 'Cette photo est déjà offerte.' }, 400)

  const maintenant = new Date().toISOString()
  for (const photo of cibles) {
    if (Boolean(photo.selectionnee) === valeur) continue
    await payload.update({
      collection: 'photos-clients',
      id: photo.id,
      data: { selectionnee: valeur, selectionneeLe: valeur ? maintenant : null },
    })
    photo.selectionnee = valeur
  }
  return json({ ok: true, recap: recapitulatif(seance, photos) })
}
