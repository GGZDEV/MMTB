import { photosDeLaSeance, recapitulatif } from '@/lib/galeries/acces'
import { adminConnecte } from '@/lib/galeries/admin'
import { envoyerLienClient, lienGalerie, notifierDeblocage } from '@/lib/galeries/emails'
import { chiffrer, dechiffrer, empreinteToken, nouveauPin, nouveauToken } from '@/lib/galeries/securite'
import type { SeancesClient } from '@/payload-types'

/** Actions de l'admin sur une galerie client (réservé aux comptes connectés). */

type Ctx = { params: Promise<{ id: string; action: string }> }

/** Statut à retrouver quand on prolonge une galerie expirée. */
function statutSansExpiration(s: SeancesClient): SeancesClient['statut'] {
  if (s.paiement?.statut === 'recu' || s.debloqueeLe) return 'payee'
  if (s.selectionValideeLe) return 'validee'
  return s.envoyeeLe ? 'envoyee' : 'brouillon'
}

export async function GET(req: Request, { params }: Ctx) {
  const { payload, ok } = await adminConnecte(req)
  if (!ok) return Response.json({ erreur: 'Connexion requise.' }, { status: 401 })
  const { id, action } = await params
  if (action !== 'infos') return Response.json({ erreur: 'Action inconnue.' }, { status: 404 })
  const seance = await payload.findByID({ collection: 'seances-clients', id: Number(id), depth: 0 }).catch(() => null)
  if (!seance) return Response.json({ erreur: 'Introuvable.' }, { status: 404 })
  const photos = await photosDeLaSeance(payload, seance.id)
  const choisies = photos.filter((p) => p.offerte || p.selectionnee)
  return Response.json(
    {
      lien: lienGalerie(seance),
      pin: seance.pinActif ? dechiffrer(seance.pinChiffre) : null,
      statut: seance.statut,
      expireLe: seance.expireLe,
      photosOffertesPrevues: seance.photosOffertes,
      recap: recapitulatif(seance, photos),
      paiement: seance.paiement,
      choisies: choisies.map((p) => ({ id: p.id, nom: p.nomOriginal, offerte: p.offerte })),
      lightroom: choisies.map((p) => p.nomOriginal.replace(/\.[^.]+$/, '')).join(', '),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(req: Request, { params }: Ctx) {
  const { payload, ok } = await adminConnecte(req)
  if (!ok) return Response.json({ erreur: 'Connexion requise.' }, { status: 401 })
  const { id, action } = await params
  const seance = await payload.findByID({ collection: 'seances-clients', id: Number(id), depth: 0 }).catch(() => null)
  if (!seance) return Response.json({ erreur: 'Introuvable.' }, { status: 404 })
  const maintenant = new Date().toISOString()
  const maj = (data: Partial<SeancesClient>) =>
    payload.update({ collection: 'seances-clients', id: seance.id, data: data as never })

  switch (action) {
    case 'envoyer': {
      const photos = await photosDeLaSeance(payload, seance.id)
      if (!photos.length) return Response.json({ erreur: 'Ajoutez d’abord des photos.' }, { status: 400 })
      const s = await maj({ statut: seance.statut === 'brouillon' ? 'envoyee' : seance.statut, envoyeeLe: maintenant })
      try {
        await envoyerLienClient(payload, s)
      } catch (e) {
        payload.logger.error({ err: e }, 'E-mail de galerie non envoyé')
        return Response.json({ ok: true, avertissement: 'Galerie activée, mais l’e-mail n’a pas pu partir. Envoyez le lien vous-même.' })
      }
      return Response.json({ ok: true, message: 'Galerie envoyée au client (lien seulement, sans le PIN).' })
    }
    case 'debloquer': {
      if (!seance.selectionValideeLe) return Response.json({ erreur: 'Le client n’a pas encore validé sa sélection.' }, { status: 400 })
      const s = await maj({
        statut: 'payee',
        debloqueeLe: maintenant,
        paiement: { ...seance.paiement, statut: 'recu', recuLe: maintenant, montantRecuCentimes: seance.paiement?.montantAttenduCentimes ?? 0 },
      })
      await notifierDeblocage(payload, s).catch((e) => payload.logger.error({ err: e }, 'E-mail de déblocage non envoyé'))
      return Response.json({ ok: true, message: 'Photos débloquées. Le client a été prévenu par e-mail.' })
    }
    case 'rouvrir':
      await maj({
        statut: 'envoyee',
        selectionValideeLe: null,
        debloqueeLe: null,
        paiement: { ...seance.paiement, statut: 'aucun', recuLe: null, montantRecuCentimes: null, montantAttenduCentimes: null, nbSupplements: null },
      })
      return Response.json({ ok: true, message: 'Sélection rouverte : le client peut à nouveau modifier ses choix.' })
    case 'regenerer-lien': {
      const token = nouveauToken()
      await maj({ tokenEmpreinte: empreinteToken(token), tokenChiffre: chiffrer(token) })
      return Response.json({ ok: true, message: 'Nouveau lien créé. L’ancien ne fonctionne plus.' })
    }
    case 'regenerer-pin':
      await maj({ pinChiffre: chiffrer(nouveauPin()), pinVersion: (seance.pinVersion ?? 1) + 1 })
      return Response.json({ ok: true, message: 'Nouveau PIN créé. L’ancien ne fonctionne plus.' })
    case 'prolonger': {
      const { jours = 30 } = (await req.json().catch(() => ({}))) as { jours?: number }
      const base = Math.max(Date.now(), new Date(seance.expireLe).getTime())
      const expireLe = new Date(base + Math.max(1, Math.min(365, Number(jours) || 30)) * 86_400_000).toISOString()
      await maj({ expireLe, statut: seance.statut === 'expiree' ? statutSansExpiration(seance) : seance.statut })
      return Response.json({ ok: true, message: `Galerie prolongée jusqu’au ${new Date(expireLe).toLocaleDateString('fr-FR')}.` })
    }
    default:
      return Response.json({ erreur: 'Action inconnue.' }, { status: 404 })
  }
}
