// @vitest-environment node
import { getPayload, Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { POST as televerser } from '@/app/(payload)/api/galeries-clients/televersement/route'
import { POST as routePin } from '@/app/(galerie-client)/galerie/[token]/pin/route'
import { POST as routeSelection } from '@/app/(galerie-client)/galerie/[token]/selection/route'
import { POST as routeValider } from '@/app/(galerie-client)/galerie/[token]/valider/route'
import { GET as routePhoto } from '@/app/(galerie-client)/galerie/[token]/photo/[id]/[variante]/route'
import { GET as routeZip } from '@/app/(galerie-client)/galerie/[token]/zip/route'
import fs from 'fs'

import { cheminAbsolu } from '@/lib/galeries/stockage'
import { chiffrer, dechiffrer, empreinteToken, nouveauToken } from '@/lib/galeries/securite'
import type { SeancesClient } from '@/payload-types'
import { attendre, enteteAdmin, jpegDeTest, sha256 } from '../helpers/galeries'

let payload: Payload
let seance: SeancesClient
let token: string
let pin: string
let cookie = ''
const originaux: Record<string, Buffer> = {}
const ids: Record<string, number> = {}

const req = (chemin: string, init: RequestInit & { sansCookie?: boolean } = {}) =>
  new Request(`http://localhost/galerie/${token}${chemin}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.sansCookie || !cookie ? {} : { cookie }), ...(init.headers as object) },
  })
const photo = (id: number, variante: string, sansCookie = false, t = token) =>
  routePhoto(req(`/photo/${id}/${variante}`, { sansCookie }), { params: Promise.resolve({ token: t, id: String(id), variante }) })
/** Vrai si la route renvoie exactement le fichier filigrané préparé à l'envoi. */
const estFiligrane = async (id: number, variante: 'apercu' | 'miniature') => {
  const doc = await payload.findByID({ collection: 'photos-clients', id, depth: 0 })
  const r = await photo(id, variante)
  expect(r.status).toBe(200)
  const fichier = fs.readFileSync(cheminAbsolu(variante === 'apercu' ? doc.cheminApercu : doc.cheminMiniature)!)
  return sha256(Buffer.from(await r.arrayBuffer())) === sha256(fichier)
}
const p = () => ({ params: Promise.resolve({ token }) })

describe('Galeries clients — accès client', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const admin = await enteteAdmin(payload)
    seance = await payload.create({
      collection: 'seances-clients',
      data: { nomClient: 'Test Accès', email: 'c@example.com', prixUnitaire: 15 } as never,
    })
    token = dechiffrer(seance.tokenChiffre)!
    pin = dechiffrer(seance.pinChiffre)!
    for (const nom of ['offerte.jpg', 'supplement.jpg', 'autre.jpg']) {
      originaux[nom] = await jpegDeTest(800, 600)
      const r = await televerser(
        new Request(`http://localhost/x?seance=${seance.id}`, {
          method: 'POST',
          headers: { ...admin, 'X-Nom-Fichier': nom },
          body: new Uint8Array(originaux[nom]),
        }),
      )
      ids[nom] = (await r.json()).id
    }
    await attendre(async () => (await payload.find({ collection: 'photos-clients', where: { and: [{ seance: { equals: seance.id } }, { traitement: { equals: 'pret' } }] } })).totalDocs === 3)
    await payload.update({ collection: 'photos-clients', id: ids['offerte.jpg'], data: { offerte: true } })
  })

  it('galerie en brouillon ou token inconnu : introuvable', async () => {
    expect((await photo(ids['offerte.jpg'], 'miniature')).status).toBe(404)
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { statut: 'envoyee' } })
    expect((await photo(ids['offerte.jpg'], 'miniature', false, nouveauToken())).status).toBe(404)
    expect((await photo(ids['offerte.jpg'], 'miniature', false, 'abc')).status).toBe(404)
  })

  it('sans PIN : accès refusé, même aux miniatures', async () => {
    expect((await photo(ids['offerte.jpg'], 'miniature', true)).status).toBe(401)
    expect((await photo(ids['offerte.jpg'], 'original', true)).status).toBe(401)
  })

  it('mauvais PIN refusé, bon PIN : cookie httpOnly limité à la galerie', async () => {
    const faux = pin === '000000' ? '111111' : '000000'
    expect((await routePin(req('/pin', { method: 'POST', body: JSON.stringify({ pin: faux }) }), p())).status).toBe(403)
    const r = await routePin(req('/pin', { method: 'POST', body: JSON.stringify({ pin }) }), p())
    expect(r.status).toBe(200)
    const setCookie = r.headers.get('set-cookie')!
    expect(setCookie).toMatch(/HttpOnly/)
    expect(setCookie).toMatch(/SameSite=Lax/)
    expect(setCookie).toContain(`Path=/galerie/${token}`)
    expect(r.headers.get('x-robots-tag')).toContain('noindex')
    cookie = setCookie.split(';')[0]
    expect((await photo(ids['offerte.jpg'], 'miniature')).status).toBe(200)
  })

  it('une photo d’une autre galerie n’est jamais servie', async () => {
    const autre = await payload.find({ collection: 'photos-clients', where: { seance: { not_equals: seance.id } }, limit: 1 })
    if (autre.docs[0]) expect((await photo(autre.docs[0].id, 'miniature')).status).toBe(404)
  })

  it('photo offerte : téléchargeable tout de suite, octet pour octet', async () => {
    const r = await photo(ids['offerte.jpg'], 'original')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-disposition')).toMatch(/^attachment/)
    expect(sha256(await r.arrayBuffer())).toBe(sha256(originaux['offerte.jpg']))
  })

  it('« tout sélectionner » et tarif dégressif calculés par le serveur', async () => {
    const tout = [ids['supplement.jpg'], ids['autre.jpg']]
    const r = await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoIds: tout, selectionnee: true }) }), p())
    expect((await r.json()).recap).toMatchObject({ supplements: 2, gratuites: 0, montantCentimes: 3000 })
    // 1 photo offerte toutes les 2 : la 2e est gratuite.
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { offerteToutesLes: 2 } })
    const r2 = await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoIds: tout, selectionnee: true }) }), p())
    expect((await r2.json()).recap).toMatchObject({ supplements: 2, gratuites: 1, economieCentimes: 1500, montantCentimes: 1500 })
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { offerteToutesLes: 5 } })
    // Une photo offerte dans le lot : tout est refusé.
    const r3 = await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoIds: [ids['offerte.jpg'], ids['autre.jpg']], selectionnee: false }) }), p())
    expect(r3.status).toBe(400)
    await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoIds: tout, selectionnee: false }) }), p())
  })

  it('sélection, calcul du montant, verrouillage et attente de paiement', async () => {
    const choix = await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoId: ids['supplement.jpg'], selectionnee: true }) }), p())
    expect((await choix.json()).recap).toMatchObject({ offertes: 1, supplements: 1, montantCentimes: 1500 })
    // Une photo offerte ne peut pas être « achetée ».
    expect((await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoId: ids['offerte.jpg'], selectionnee: true }) }), p())).status).toBe(400)

    expect((await photo(ids['supplement.jpg'], 'original')).status).toBe(403)
    await payload.update({ collection: 'photos-clients', id: ids['autre.jpg'], data: { selectionnee: true } })
    // La liste envoyée à la validation fait foi (« autre » cochée côté écran, pas encore enregistrée, puis décochée).
    const v = await routeValider(req('/valider', { method: 'POST', body: JSON.stringify({ photoIds: [ids['supplement.jpg'], ids['offerte.jpg']] }) }), p())
    expect(v.status).toBe(200)
    const s = await payload.findByID({ collection: 'seances-clients', id: seance.id })
    expect(s.statut).toBe('validee')
    expect(s.paiement?.statut).toBe('en_attente')
    expect(s.paiement?.montantAttenduCentimes).toBe(1500)
    expect((await payload.findByID({ collection: 'photos-clients', id: ids['autre.jpg'] })).selectionnee).toBe(false)

    // Verrouillée : plus de modification possible côté client.
    expect((await routeSelection(req('/selection', { method: 'POST', body: JSON.stringify({ photoId: ids['autre.jpg'], selectionnee: true }) }), p())).status).toBe(409)
    // Avant paiement : supplément refusé, ZIP = offertes seulement.
    expect((await photo(ids['supplement.jpg'], 'original')).status).toBe(403)
    expect((await photo(ids['autre.jpg'], 'original')).status).toBe(403)
    // Avant paiement : l'aperçu affiché est bien la version filigranée.
    expect(await estFiligrane(ids['supplement.jpg'], 'apercu')).toBe(true)
    expect(await estFiligrane(ids['supplement.jpg'], 'miniature')).toBe(true)
  })

  it('après déblocage : supplément téléchargeable, ZIP sans compression et fichiers intacts', async () => {
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { statut: 'payee' } })
    const r = await photo(ids['supplement.jpg'], 'original')
    expect(sha256(await r.arrayBuffer())).toBe(sha256(originaux['supplement.jpg']))
    expect((await photo(ids['autre.jpg'], 'original')).status).toBe(403) // jamais choisie
    // Photos offertes ou payées : affichées sans filigrane ; les autres gardent le filigrane.
    expect(await estFiligrane(ids['supplement.jpg'], 'apercu')).toBe(false)
    expect(await estFiligrane(ids['offerte.jpg'], 'miniature')).toBe(false)
    expect(await estFiligrane(ids['autre.jpg'], 'apercu')).toBe(true)

    const zip = Buffer.from(await (await routeZip(req('/zip'), p())).arrayBuffer())
    expect(zip.readUInt32LE(0)).toBe(0x04034b50)
    expect(zip.readUInt16LE(8)).toBe(0) // méthode 0 = « store »
    expect(zip.indexOf(originaux['offerte.jpg'])).toBeGreaterThan(0)
    expect(zip.indexOf(originaux['supplement.jpg'])).toBeGreaterThan(0)
    expect(zip.indexOf(originaux['autre.jpg'])).toBe(-1)
  })

  it('nouveau PIN : l’ancienne session ne fonctionne plus', async () => {
    await payload.update({
      collection: 'seances-clients',
      id: seance.id,
      data: { pinChiffre: chiffrer('123456'), pinVersion: (seance.pinVersion ?? 1) + 1 },
    })
    expect((await photo(ids['offerte.jpg'], 'miniature')).status).toBe(401)
  })

  it('nouveau lien : l’ancien ne fonctionne plus', async () => {
    const nouveau = nouveauToken()
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { tokenEmpreinte: empreinteToken(nouveau), tokenChiffre: chiffrer(nouveau) } })
    expect((await photo(ids['offerte.jpg'], 'miniature')).status).toBe(404)
  })

  it('galerie expirée : refusée', async () => {
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { expireLe: new Date(Date.now() - 1000).toISOString(), pinActif: false } })
    const nouveau = nouveauToken()
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { tokenEmpreinte: empreinteToken(nouveau), tokenChiffre: chiffrer(nouveau) } })
    token = nouveau
    expect((await photo(ids['offerte.jpg'], 'miniature')).status).toBe(410)
  })
})
