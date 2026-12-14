import { controlerAcces, estVerrouillee, json, photosDeLaSeance, recapitulatif } from '@/lib/galeries/acces'
import { trop } from '@/lib/galeries/limite'

/** Coche / décoche une photo en supplément (tant que la sélection n'est pas validée). */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const refus = trop(req, 'action')
  if (refus) return refus
  const { token } = await params
  const acces = await controlerAcces(req, token)
  if (acces instanceof Response) return acces
  const { payload, seance } = acces
  if (estVerrouillee(seance)) return json({ erreur: 'La sélection est déjà validée.' }, 409)

  const { photoId, selectionnee } = (await req.json().catch(() => ({}))) as { photoId?: number; selectionnee?: boolean }
  const photos = await photosDeLaSeance(payload, seance.id)
  const photo = photos.find((p) => p.id === Number(photoId))
  if (!photo) return json({ erreur: 'Photo introuvable.' }, 404)
  if (photo.offerte) return json({ erreur: 'Cette photo est déjà offerte.' }, 400)

  await payload.update({
    collection: 'photos-clients',
    id: photo.id,
    data: { selectionnee: Boolean(selectionnee), selectionneeLe: selectionnee ? new Date().toISOString() : null },
  })
  photo.selectionnee = Boolean(selectionnee)
  return json({ ok: true, recap: recapitulatif(seance, photos) })
}
