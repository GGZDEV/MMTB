// @vitest-environment node
import { getPayload, Payload } from 'payload'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import config from '@/payload.config'
import { GET as infos, POST as action } from '@/app/(payload)/api/galeries-clients/seances/[id]/[action]/route'
import { POST as televerser } from '@/app/(payload)/api/galeries-clients/televersement/route'
import { POST as routeValider } from '@/app/(galerie-client)/galerie/[token]/valider/route'
import { trouverSeance } from '@/lib/galeries/acces'
import type { SeancesClient } from '@/payload-types'
import { enteteAdmin, jpegDeTest } from '../helpers/galeries'

let payload: Payload
let admin: Record<string, string>
let seance: SeancesClient
const emails: { to: string; subject: string; html: string }[] = []

const appel = async (nom: string, corps: object = {}, entetes = admin) => {
  const r = await action(new Request('http://localhost/x', { method: 'POST', headers: entetes, body: JSON.stringify(corps) }), {
    params: Promise.resolve({ id: String(seance.id), action: nom }),
  })
  return { status: r.status, ...(await r.json()) }
}
const lireInfos = async () =>
  (await infos(new Request('http://localhost/x', { headers: admin }), { params: Promise.resolve({ id: String(seance.id), action: 'infos' }) })).json()

describe('Galeries clients — actions admin et e-mails', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    admin = await enteteAdmin(payload)
    vi.spyOn(payload, 'sendEmail').mockImplementation(async (m) => {
      emails.push(m as never)
    })
    process.env.PHOTOGRAPHE_EMAIL = 'photographe@example.com'
    seance = await payload.create({
      collection: 'seances-clients',
      data: { nomClient: 'Léa <Martin>', email: 'lea@example.com', prixUnitaire: 15 } as never,
    })
    for (const nom of ['DSC_0001.jpg', 'DSC_0002.jpg', 'DSC_0003.jpg']) {
      await televerser(
        new Request(`http://localhost/x?seance=${seance.id}`, {
          method: 'POST',
          headers: { ...admin, 'X-Nom-Fichier': nom },
          body: new Uint8Array(await jpegDeTest(64, 64)),
        }),
      )
    }
  })

  it('actions refusées sans connexion', async () => {
    expect((await appel('debloquer', {}, {})).status).toBe(401)
  })

  it('envoyer : statut « envoyée », e-mail au client avec le lien mais SANS le PIN', async () => {
    const r = await appel('envoyer')
    expect(r.ok).toBe(true)
    const i = await lireInfos()
    expect(i.statut).toBe('envoyee')
    const mail = emails.find((m) => m.to === 'lea@example.com')!
    expect(mail.html).toContain(i.lien)
    expect(mail.html).not.toContain(i.pin)
    expect(mail.html).toContain('Léa &#60;Martin&#62;')
  })

  it('validation client → e-mail à la photographe ; déblocage → e-mail au client', async () => {
    const photos = await payload.find({ collection: 'photos-clients', where: { seance: { equals: seance.id } }, sort: 'nomOriginal' })
    await payload.update({ collection: 'photos-clients', id: photos.docs[0].id, data: { offerte: true } })
    await payload.update({ collection: 'photos-clients', id: photos.docs[1].id, data: { selectionnee: true } })
    await payload.update({ collection: 'photos-clients', id: photos.docs[2].id, data: { selectionnee: true } })
    await payload.update({ collection: 'seances-clients', id: seance.id, data: { pinActif: false } })

    const token = (await lireInfos()).lien.split('/').pop()
    await routeValider(new Request('http://localhost/x', { method: 'POST' }), { params: Promise.resolve({ token }) })
    const notif = emails.find((m) => m.to === 'photographe@example.com')!
    expect(notif.subject).toContain('30')
    expect(notif.html).toContain('3</strong>')
    expect(notif.html).toContain(`/admin/collections/seances-clients/${seance.id}`)

    const i = await lireInfos()
    expect(i.lightroom).toBe('DSC_0001, DSC_0002, DSC_0003')
    expect(i.paiement.montantAttenduCentimes).toBe(3000)

    expect((await appel('debloquer')).ok).toBe(true)
    const s = await payload.findByID({ collection: 'seances-clients', id: seance.id })
    expect(s.statut).toBe('payee')
    expect(s.paiement?.statut).toBe('recu')
    expect(s.paiement?.montantRecuCentimes).toBe(3000)
    expect(emails.filter((m) => m.to === 'lea@example.com')).toHaveLength(2)
  })

  it('rouvrir la sélection, prolonger, régénérer lien et PIN', async () => {
    await appel('rouvrir')
    let s = await payload.findByID({ collection: 'seances-clients', id: seance.id })
    expect(s.statut).toBe('envoyee')
    expect(s.paiement?.statut).toBe('aucun')

    const avant = new Date(s.expireLe).getTime()
    await appel('prolonger', { jours: 30 })
    s = await payload.findByID({ collection: 'seances-clients', id: seance.id })
    expect(Math.round((new Date(s.expireLe).getTime() - avant) / 86_400_000)).toBe(30)

    const ancien = await lireInfos()
    await appel('regenerer-lien')
    await appel('regenerer-pin')
    const nouveau = await lireInfos()
    expect(nouveau.lien).not.toBe(ancien.lien)
    expect(await trouverSeance(payload, ancien.lien.split('/').pop())).toBeNull()
    expect(await trouverSeance(payload, nouveau.lien.split('/').pop())).not.toBeNull()
    s = await payload.findByID({ collection: 'seances-clients', id: seance.id })
    expect(s.pinVersion).toBe(2)
  })
})
