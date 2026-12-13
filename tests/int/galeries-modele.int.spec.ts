// @vitest-environment node
import { getPayload, Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { dechiffrer, empreinteToken } from '@/lib/galeries/securite'

let payload: Payload

describe('Galeries clients — modèle de données', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('crée une séance avec lien et PIN chiffrés, valeurs par défaut', async () => {
    const s = await payload.create({
      collection: 'seances-clients',
      // Seuls les champs obligatoires sans valeur par défaut : on vérifie les valeurs par défaut.
      data: { nomClient: 'Test Modèle', email: 'client@example.com' } as never,
    })
    expect(s.statut).toBe('brouillon')
    expect(s.photosOffertes).toBe(5)
    expect(s.prixUnitaire).toBe(15)
    const jours = (new Date(s.expireLe).getTime() - Date.now()) / 86_400_000
    expect(Math.round(jours)).toBe(60)

    const token = dechiffrer(s.tokenChiffre)!
    expect(token).toHaveLength(43)
    expect(s.tokenEmpreinte).toBe(empreinteToken(token))
    expect(dechiffrer(s.pinChiffre)).toMatch(/^\d{6}$/)
  })

  it('les visiteurs non connectés ne voient rien', async () => {
    await expect(
      payload.find({ collection: 'seances-clients', overrideAccess: false }),
    ).rejects.toThrow()
    await expect(payload.find({ collection: 'photos-clients', overrideAccess: false })).rejects.toThrow()
  })

  it('les champs secrets ne sortent jamais par l’API, même pour un admin', async () => {
    const user = (await payload.find({ collection: 'users', limit: 1 })).docs[0] ??
      (await payload.create({ collection: 'users', data: { email: 'admin-test@example.com', password: 'test-test-test' } }))
    const res = await payload.find({ collection: 'seances-clients', overrideAccess: false, user })
    expect(res.docs.length).toBeGreaterThan(0)
    for (const d of res.docs) {
      expect(d.tokenChiffre).toBeUndefined()
      expect(d.tokenEmpreinte).toBeUndefined()
      expect(d.pinChiffre).toBeUndefined()
    }
  })
})
