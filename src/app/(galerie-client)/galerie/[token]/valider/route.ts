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
