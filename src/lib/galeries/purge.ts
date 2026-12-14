import type { Payload } from 'payload'

import { supprimerDossierSeance } from './stockage'

/**
 * Tâche planifiée (une fois par jour, et peu après le démarrage) :
 * 1. passe en « expirée » les galeries dont la date est dépassée ;
 * 2. supprime les FICHIERS des galeries expirées depuis plus de GALERIES_PURGE_JOURS jours (90 par défaut).
 *    La fiche de la galerie est gardée (historique, montants), avec la date de suppression.
 */
export function joursAvantPurge(): number {
  const n = Number(process.env.GALERIES_PURGE_JOURS)
  return Number.isFinite(n) && n >= 0 ? n : 90
}

export async function purgerGaleries(payload: Payload, maintenant = new Date()): Promise<{ expirees: number; purgees: number }> {
  const expirees = await payload.update({
    collection: 'seances-clients',
    where: { and: [{ expireLe: { less_than: maintenant.toISOString() } }, { statut: { not_equals: 'expiree' } }] },
    data: { statut: 'expiree' },
  })

  const limite = new Date(maintenant.getTime() - joursAvantPurge() * 86_400_000).toISOString()
  const aPurger = await payload.find({
    collection: 'seances-clients',
    where: { and: [{ expireLe: { less_than: limite } }, { fichiersPurgesLe: { exists: false } }] },
    limit: 0,
    depth: 0,
  })
  for (const s of aPurger.docs) {
    await supprimerDossierSeance(s.id)
    await payload.update({
      collection: 'photos-clients',
      where: { seance: { equals: s.id } },
      data: { cheminOriginal: null, cheminApercu: null, cheminMiniature: null, traitement: 'erreur', erreurTraitement: 'Fichiers supprimés (galerie expirée)' },
    })
    await payload.update({ collection: 'seances-clients', id: s.id, data: { fichiersPurgesLe: maintenant.toISOString() } })
    payload.logger.info(`Galerie client ${s.id} : fichiers supprimés (expirée depuis plus de ${joursAvantPurge()} jours).`)
  }
  return { expirees: expirees.docs.length, purgees: aPurger.docs.length }
}

const g = globalThis as unknown as { __purgeGaleries?: NodeJS.Timeout }

export function planifierPurge(payload: Payload): void {
  if (g.__purgeGaleries || process.env.NODE_ENV === 'test') return
  const lancer = () => purgerGaleries(payload).catch((e) => payload.logger.error({ err: e }, 'Purge des galeries impossible'))
  setTimeout(lancer, 60_000).unref()
  g.__purgeGaleries = setInterval(lancer, 24 * 3_600_000)
  g.__purgeGaleries.unref()
}
