import { controlerAcces, peutTelecharger } from '@/lib/galeries/acces'
import { envoyerFichier } from '@/lib/galeries/envoiFichier'
import { trop } from '@/lib/galeries/limite'

/**
 * Fichiers d'une galerie client : miniature, aperçu (filigranés) ou original HD.
 * L'original n'est servi que si la photo est offerte, ou choisie et payée.
 */
export async function GET(req: Request, { params }: { params: Promise<{ token: string; id: string; variante: string }> }) {
  const { token, id, variante } = await params
  const refus = trop(req, variante === 'original' ? 'telechargement' : 'fichier')
  if (refus) return refus
  const acces = await controlerAcces(req, token)
  if (acces instanceof Response) return acces
  const { payload, seance } = acces

  const photo = await payload.findByID({ collection: 'photos-clients', id: Number(id), depth: 0 }).catch(() => null)
  const seanceId = photo && (typeof photo.seance === 'object' ? photo.seance.id : photo.seance)
  if (!photo || seanceId !== seance.id) return new Response('Introuvable', { status: 404 })

  const entetes = { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' }
  let rep: Response
  if (variante === 'miniature') rep = await envoyerFichier(photo.cheminMiniature, { cache: 'private, max-age=86400' })
  else if (variante === 'apercu') rep = await envoyerFichier(photo.cheminApercu, { cache: 'private, max-age=86400' })
  else if (variante === 'original') {
    if (!peutTelecharger(seance, photo)) return new Response('En attente de paiement', { status: 403, headers: entetes })
    rep = await envoyerFichier(photo.cheminOriginal, { nomTelechargement: photo.nomOriginal })
  } else return new Response('Introuvable', { status: 404 })
  for (const [k, v] of Object.entries(entetes)) rep.headers.set(k, v)
  return rep
}
