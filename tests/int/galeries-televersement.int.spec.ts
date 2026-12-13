// @vitest-environment node
import fs from 'fs'
import { getPayload, Payload } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { POST as televerser } from '@/app/(payload)/api/galeries-clients/televersement/route'
import { GET as fichierAdmin } from '@/app/(payload)/api/galeries-clients/photos/[id]/[variante]/route'
import { cheminAbsolu } from '@/lib/galeries/stockage'
import { attendre, enteteAdmin, jpegDeTest, sha256 } from '../helpers/galeries'

let payload: Payload
let admin: Record<string, string>
let seanceId: number

const envoyer = (corps: Buffer, nom: string, entetes: Record<string, string> = admin) =>
  televerser(
    new Request(`http://localhost/api/galeries-clients/televersement?seance=${seanceId}`, {
      method: 'POST',
      headers: { ...entetes, 'X-Nom-Fichier': encodeURIComponent(nom) },
      body: new Uint8Array(corps),
    }),
  )

describe('Galeries clients — envoi des photos et aperçus', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    admin = await enteteAdmin(payload)
    seanceId = (await payload.create({ collection: 'seances-clients', data: { nomClient: 'Test Envoi', email: 'c@example.com' } as never })).id
  })

  it('refuse un envoi sans être connecté', async () => {
    const r = await envoyer(await jpegDeTest(50, 50), 'a.jpg', {})
    expect(r.status).toBe(401)
  })

  it('refuse un fichier qui n’est pas un JPEG', async () => {
    const r = await envoyer(Buffer.from('pas une image'), 'faux.jpg')
    expect(r.status).toBe(415)
  })

  it('garde l’original octet pour octet, génère aperçu filigrané et miniature', async () => {
    const original = await jpegDeTest()
    const r = await envoyer(original, 'IMG_0042.jpg')
    expect(r.status).toBe(201)
    const { id, sha256: hashServeur } = await r.json()
    expect(hashServeur).toBe(sha256(original))

    // Original sur le disque : identique, métadonnées comprises.
    const photo = await payload.findByID({ collection: 'photos-clients', id })
    const surDisque = fs.readFileSync(cheminAbsolu(photo.cheminOriginal)!)
    expect(sha256(surDisque)).toBe(sha256(original))
    expect(photo.taille).toBe(original.length)

    await attendre(async () => (await payload.findByID({ collection: 'photos-clients', id })).traitement === 'pret')
    const pret = await payload.findByID({ collection: 'photos-clients', id })
    expect(pret.largeur).toBe(3000)
    const apercu = await sharp(cheminAbsolu(pret.cheminApercu)!).metadata()
    expect(Math.max(apercu.width!, apercu.height!)).toBe(1600)
    expect(apercu.exif).toBeUndefined()
    const mini = await sharp(cheminAbsolu(pret.cheminMiniature)!).metadata()
    expect(Math.max(mini.width!, mini.height!)).toBe(400)

    // Téléchargement de l'original (admin) : même empreinte SHA-256.
    const dl = await fichierAdmin(new Request('http://localhost/x', { headers: admin }), {
      params: Promise.resolve({ id: String(id), variante: 'original' }),
    })
    expect(dl.headers.get('content-disposition')).toContain('attachment')
    expect(sha256(await dl.arrayBuffer())).toBe(sha256(original))

    // Le même fichier renvoyé n'est pas dupliqué.
    const bis = await envoyer(original, 'IMG_0042.jpg')
    expect((await bis.json()).doublon).toBe(true)
  })

  it('supprimer la galerie supprime ses photos et ses fichiers', async () => {
    const photos = await payload.find({ collection: 'photos-clients', where: { seance: { equals: seanceId } } })
    const fichier = cheminAbsolu(photos.docs[0].cheminOriginal)!
    await payload.delete({ collection: 'seances-clients', id: seanceId })
    expect(fs.existsSync(fichier)).toBe(false)
    expect((await payload.find({ collection: 'photos-clients', where: { seance: { equals: seanceId } } })).totalDocs).toBe(0)
  })
})
