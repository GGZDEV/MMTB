import { controlerAcces, peutTelecharger } from '@/lib/galeries/acces'
import { versionPropre } from '@/lib/galeries/apercus'
import { envoyerFichier } from '@/lib/galeries/envoiFichier'
import { trop } from '@/lib/galeries/limite'

/**
 * Fichiers d'une galerie client : miniature, aperçu (filigranés) ou original HD.
 * L'original n'est servi que si la photo est offerte, ou choisie et payée.
 * Ces photos-là s'affichent aussi SANS filigrane (version propre) ; les autres gardent l'aperçu filigrané.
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
  if (variante === 'miniature' || variante === 'apercu') {
    const propre = peutTelecharger(seance, photo)
    const chemin = propre
      ? await versionPropre(photo, variante)
      : variante === 'apercu'
        ? photo.cheminApercu
        : photo.cheminMiniature
    // La page ajoute « ?v=propre » à l'adresse une fois la photo débloquée : le navigateur ne réutilise
    // donc jamais l'aperçu filigrané gardé en cache, ni l'inverse.
    rep = await envoyerFichier(chemin, { cache: 'private, max-age=86400' })
  }
  else if (variante === 'original') {
    if (!peutTelecharger(seance, photo)) return new Response('En attente de paiement', { status: 403, headers: entetes })
    rep = await envoyerFichier(photo.cheminOriginal, { nomTelechargement: photo.nomOriginal })
  } else return new Response('Introuvable', { status: 404 })
  for (const [k, v] of Object.entries(entetes)) rep.headers.set(k, v)
  return rep
}
