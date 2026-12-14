import type { Payload } from 'payload'

import { SITE_NAME, SITE_URL } from '@/lib/site'
import type { SeancesClient } from '@/payload-types'

import { formatEuros, type Recapitulatif } from './montant'
import { dechiffrer } from './securite'

/**
 * E-mails des galeries clients (SMTP_* dans .env ; sans SMTP, ils sont écrits dans les journaux).
 * Le PIN n'est JAMAIS mis dans un e-mail : la photographe le transmet par un autre canal.
 */

const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const date = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export function lienGalerie(seance: SeancesClient): string | null {
  const token = dechiffrer(seance.tokenChiffre)
  return token ? `${SITE_URL}/galerie/${token}` : null
}

function gabarit(titre: string, paragraphes: string[], bouton?: { texte: string; lien: string }): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#16110E;font-family:Arial,sans-serif;color:#EFE4D8">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font-family:Georgia,serif;font-size:22px;margin:0 0 24px">${echapper(SITE_NAME)}</p>
<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:28px;margin:0 0 16px">${titre}</h1>
${paragraphes.map((p) => `<p style="line-height:1.6;margin:0 0 14px">${p}</p>`).join('\n')}
${bouton ? `<p style="margin:24px 0"><a href="${bouton.lien}" style="background:#E8B48A;color:#16110E;padding:12px 22px;border-radius:99px;text-decoration:none;font-weight:bold">${bouton.texte}</a></p><p style="font-size:12px;color:#B5A492;word-break:break-all">${bouton.lien}</p>` : ''}
</div></body></html>`
}

async function emailPhotographe(payload: Payload): Promise<string | null> {
  if (process.env.PHOTOGRAPHE_EMAIL) return process.env.PHOTOGRAPHE_EMAIL
  const s = await payload.findGlobal({ slug: 'settings', depth: 0 }).catch(() => null)
  return s?.notificationEmail || s?.email || null
}

/** Au client, à l'envoi de la galerie : le lien seulement. */
export async function envoyerLienClient(payload: Payload, seance: SeancesClient): Promise<void> {
  const lien = lienGalerie(seance)
  if (!lien) throw new Error('Lien de galerie illisible')
  const nom = echapper(seance.nomClient)
  await payload.sendEmail({
    to: seance.email,
    subject: `Vos photos sont prêtes — ${SITE_NAME}`,
    html: gabarit(
      `Bonjour ${nom},`,
      [
        'Votre galerie privée est en ligne ! Vous pouvez y découvrir toutes les photos de votre séance, télécharger vos photos offertes et choisir celles que vous souhaitez en plus.',
        seance.pinActif ? 'Pour l’ouvrir, il vous faudra le <strong>code à 6 chiffres</strong> que je vous transmets séparément.' : '',
        `Elle reste disponible jusqu’au <strong>${date(seance.expireLe)}</strong>.`,
        'Ce lien vous est personnel : merci de ne pas le partager.',
      ].filter(Boolean),
      { texte: 'Voir ma galerie', lien },
    ),
  })
}

/** À la photographe, quand le client valide sa sélection. */
export async function notifierSelectionValidee(payload: Payload, seance: SeancesClient, recap: Recapitulatif): Promise<void> {
  const to = await emailPhotographe(payload)
  if (!to) return payload.logger.warn('Aucune adresse pour prévenir la photographe (PHOTOGRAPHE_EMAIL ou Réglages du site).')
  const nom = echapper(seance.nomClient)
  await payload.sendEmail({
    to,
    subject: `Sélection validée : ${seance.nomClient} — ${recap.supplements ? formatEuros(recap.montantCentimes) + ' à encaisser' : 'aucun supplément'}`,
    html: gabarit(
      `${nom} a validé sa sélection`,
      [
        `Photos en tout : <strong>${recap.offertes + recap.supplements}</strong> (${recap.offertes} offerte(s) + ${recap.supplements} en supplément).`,
        recap.supplements
          ? `Montant à encaisser : <strong>${formatEuros(recap.montantCentimes)}</strong> (${recap.supplements} × ${formatEuros(recap.prixUnitaireCentimes)}${recap.gratuites ? `, dont ${recap.gratuites} offerte(s) par le tarif dégressif : − ${formatEuros(recap.economieCentimes)}` : ''}). Une fois le paiement reçu, cliquez sur « Paiement reçu → débloquer ».`
          : 'Rien à encaisser : le client garde ses photos offertes.',
      ],
      { texte: 'Ouvrir dans l’administration', lien: `${SITE_URL}/admin/collections/seances-clients/${seance.id}` },
    ),
  })
}

/** Au client, après déblocage. */
export async function notifierDeblocage(payload: Payload, seance: SeancesClient): Promise<void> {
  const lien = lienGalerie(seance)
  if (!lien) return
  await payload.sendEmail({
    to: seance.email,
    subject: `Toutes vos photos sont disponibles — ${SITE_NAME}`,
    html: gabarit(
      `Bonjour ${echapper(seance.nomClient)},`,
      [
        'Merci pour votre règlement ! Toutes vos photos sont maintenant téléchargeables en haute définition, à l’unité ou en une seule fois.',
        `Pensez à les enregistrer avant le <strong>${date(seance.expireLe)}</strong>.`,
      ],
      { texte: 'Télécharger mes photos', lien },
    ),
  })
}
