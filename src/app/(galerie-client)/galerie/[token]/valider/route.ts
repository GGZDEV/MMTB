import { controlerAcces, estVerrouillee, json, photosDeLaSeance, recapitulatif } from '@/lib/galeries/acces'
import { notifierSelectionValidee } from '@/lib/galeries/emails'
import { trop } from '@/lib/galeries/limite'

/** Valide (et verrouille) la sélection. Seul l'admin peut ensuite la rouvrir. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const refus = trop(req, 'action')
  if (refus) return refus
  const { token } = await params
  const acces = await controlerAcces(req, token)
  if (acces instanceof Response) return acces
  const { payload, seance } = acces
  if (estVerrouillee(seance)) return json({ erreur: 'La sélection est déjà validée.' }, 409)

  const photos = await photosDeLaSeance(payload, seance.id)
  // La page envoie la sélection telle qu'affichée au client : c'est elle qui fait foi
  // (évite qu'un clic encore en cours d'envoi soit perdu au moment de valider).
  const { photoIds } = (await req.json().catch(() => ({}))) as { photoIds?: unknown }
  if (Array.isArray(photoIds)) {
    const voulues = new Set(photoIds.map(Number))
    const maintenant = new Date().toISOString()
    for (const photo of photos) {
      const choisie = !photo.offerte && voulues.has(photo.id)
      if (Boolean(photo.selectionnee) === choisie) continue
      await payload.update({
        collection: 'photos-clients',
        id: photo.id,
        data: { selectionnee: choisie, selectionneeLe: choisie ? maintenant : null },
      })
      photo.selectionnee = choisie
    }
  }
  const recap = recapitulatif(seance, photos)
  const aPayer = recap.montantCentimes > 0
  const maj = await payload.update({
    collection: 'seances-clients',
    id: seance.id,
    data: {
      statut: 'validee',
      selectionValideeLe: new Date().toISOString(),
      paiement: {
        ...seance.paiement,
        statut: aPayer ? 'en_attente' : 'aucun',
        nbSupplements: recap.supplements,
        montantAttenduCentimes: recap.montantCentimes,
      },
    },
  })
  await notifierSelectionValidee(payload, maj, recap).catch((e) =>
    payload.logger.error({ err: e }, 'E-mail « sélection validée » non envoyé'),
  )
  return json({ ok: true, recap })
}
