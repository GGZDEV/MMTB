import { cookies, headers } from 'next/headers'
import { notFound } from 'next/navigation'

import { EcranPin } from '@/components/galeries/client/EcranPin'
import { GalerieClient, type PhotoVue } from '@/components/galeries/client/GalerieClient'
import { getSettings } from '@/lib/data'
import {
  COOKIE_SESSION,
  estExpiree,
  estVerrouillee,
  payloadGaleries,
  peutTelecharger,
  photosDeLaSeance,
  recapitulatif,
  sessionValide,
  trouverSeance,
} from '@/lib/galeries/acces'
import { adresseIP, LIMITES, limiter } from '@/lib/galeries/limite'
import { euroVersCentimes } from '@/lib/galeries/montant'

export default async function PageGalerie({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const ip = adresseIP(new Request('http://x', { headers: await headers() }))
  if (!limiter(`page:${ip}`, LIMITES.page.max, LIMITES.page.fenetreMs)) {
    return (
      <section className="gc-message">
        <h1>Un instant…</h1>
        <p>Trop de tentatives depuis votre connexion. Réessayez dans quelques minutes.</p>
      </section>
    )
  }
  const payload = await payloadGaleries()
  const seance = await trouverSeance(payload, token)
  if (!seance) notFound()

  if (estExpiree(seance)) {
    const s = await getSettings()
    return (
      <section className="gc-message">
        <h1>Galerie expirée</h1>
        <p>Cette galerie n’est plus disponible. Contactez le photographe pour la retrouver.</p>
        {s.email && <p><a href={`mailto:${s.email}`}>{s.email}</a></p>}
        {s.phone && <p><a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></p>}
      </section>
    )
  }

  const cookie = (await cookies()).get(COOKIE_SESSION)?.value
  if (!sessionValide(seance, cookie)) return <EcranPin token={token} nomClient={seance.nomClient} />

  const photos = (await photosDeLaSeance(payload, seance.id)).filter((p) => p.traitement === 'pret')
  const vues: PhotoVue[] = photos.map((p) => ({
    id: p.id,
    nom: p.nomOriginal,
    offerte: Boolean(p.offerte),
    selectionnee: Boolean(p.selectionnee),
    largeur: p.largeur ?? 3,
    hauteur: p.hauteur ?? 2,
    telechargeable: peutTelecharger(seance, p),
  }))
  return (
    <GalerieClient
      token={token}
      nomClient={seance.nomClient}
      photos={vues}
      prixUnitaireCentimes={euroVersCentimes(seance.prixUnitaire)}
      verrouillee={estVerrouillee(seance)}
      payee={seance.statut === 'payee'}
      recapInitial={recapitulatif(seance, photos)}
      expireLe={seance.expireLe}
    />
  )
}
