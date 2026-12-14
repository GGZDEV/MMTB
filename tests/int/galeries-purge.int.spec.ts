// @vitest-environment node
import fs from 'fs'
import { getPayload, Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { POST as televerser } from '@/app/(payload)/api/galeries-clients/televersement/route'
import { purgerGaleries } from '@/lib/galeries/purge'
import { cheminAbsolu } from '@/lib/galeries/stockage'
import robots from '@/app/robots'
import { enteteAdmin, jpegDeTest } from '../helpers/galeries'

let payload: Payload

describe('Galeries clients — expiration, purge et robots', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('robots.txt exclut les galeries privées mais pas la galerie publique', () => {
    const regles = robots().rules as { disallow: string[] }[]
    expect(regles[0].disallow).toContain('/galerie/')
    expect(regles[0].disallow).not.toContain('/galerie')
  })

  it('expire puis supprime les fichiers N jours après, en gardant la fiche', async () => {
    const jour = 86_400_000
    const creer = async (nom: string, expireIlYa: number) =>
      payload.create({
        collection: 'seances-clients',
        data: { nomClient: nom, email: 'p@example.com', statut: 'envoyee', expireLe: new Date(Date.now() - expireIlYa * jour).toISOString() } as never,
      })
    const recente = await creer('Expirée récemment', 5)
    const ancienne = await creer('Expirée il y a longtemps', 100)
    const admin = await enteteAdmin(payload)
    const r = await televerser(
      new Request(`http://localhost/x?seance=${ancienne.id}`, {
        method: 'POST',
        headers: { ...admin, 'X-Nom-Fichier': 'vieux.jpg' },
        body: new Uint8Array(await jpegDeTest(32, 32)),
      }),
    )
    const photo = await payload.findByID({ collection: 'photos-clients', id: (await r.json()).id })
    const fichier = cheminAbsolu(photo.cheminOriginal)!
    expect(fs.existsSync(fichier)).toBe(true)

    await purgerGaleries(payload)
    const a = await payload.findByID({ collection: 'seances-clients', id: ancienne.id })
    const b = await payload.findByID({ collection: 'seances-clients', id: recente.id })
    expect(a.statut).toBe('expiree')
    expect(b.statut).toBe('expiree')
    expect(a.fichiersPurgesLe).toBeTruthy()
    expect(b.fichiersPurgesLe).toBeFalsy()
    expect(fs.existsSync(fichier)).toBe(false)
  })
})
