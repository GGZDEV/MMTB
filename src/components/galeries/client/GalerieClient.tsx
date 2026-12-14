'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { calculerMontant, formatEuros, type Recapitulatif } from '@/lib/galeries/montant'

export type PhotoVue = {
  id: number
  nom: string
  offerte: boolean
  selectionnee: boolean
  largeur: number
  hauteur: number
  telechargeable: boolean
}

type Props = {
  token: string
  nomClient: string
  photos: PhotoVue[]
  prixUnitaireCentimes: number
  verrouillee: boolean
  payee: boolean
  recapInitial: Recapitulatif
  expireLe: string
}

const bloquer = (e: React.SyntheticEvent) => e.preventDefault()

export function GalerieClient({ token, nomClient, photos: initiales, prixUnitaireCentimes, verrouillee, payee, expireLe }: Props) {
  const router = useRouter()
  const [photos, setPhotos] = useState(initiales)
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const base = `/galerie/${token}`
  const recap = calculerMontant(photos, prixUnitaireCentimes)
  const telechargeables = photos.filter((p) => p.telechargeable).length

  const basculer = useCallback(
    async (p: PhotoVue) => {
      if (verrouillee || p.offerte) return
      const valeur = !p.selectionnee
      setPhotos((l) => l.map((x) => (x.id === p.id ? { ...x, selectionnee: valeur } : x)))
      const r = await fetch(`${base}/selection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId: p.id, selectionnee: valeur }),
      }).catch(() => null)
      if (!r?.ok) {
        setPhotos((l) => l.map((x) => (x.id === p.id ? { ...x, selectionnee: !valeur } : x)))
        setErreur(r?.status === 401 ? 'Session expirée : rechargez la page.' : 'Le choix n’a pas pu être enregistré. Réessayez.')
      }
    },
    [base, verrouillee],
  )

  async function valider() {
    setEnvoi(true)
    const r = await fetch(`${base}/valider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoIds: photos.filter((p) => p.selectionnee && !p.offerte).map((p) => p.id) }),
    }).catch(() => null)
    setEnvoi(false)
    confirmation.current?.close()
    if (r?.ok) router.refresh()
    else setErreur('La validation a échoué. Réessayez dans un instant.')
  }

  const etiquette = (p: PhotoVue) =>
    p.offerte ? 'Offerte' : p.selectionnee ? (verrouillee && !p.telechargeable ? 'En attente de paiement' : 'Choisie') : null

  return (
    <div className="gc">
      <div className="gc-intro">
        <h1>
          La galerie de <em>{nomClient}</em>
        </h1>
        {verrouillee ? (
          <p>
            {payee
              ? 'Toutes vos photos sont prêtes : téléchargez-les à l’unité ou en une fois.'
              : recap.supplements > 0
                ? 'Merci ! Votre sélection est validée. Vos photos offertes sont déjà téléchargeables ; les autres le seront dès réception du paiement.'
                : 'Merci ! Votre sélection est validée. Vos photos offertes sont téléchargeables.'}
          </p>
        ) : (
          <p>
            {recap.offertes > 0 && <>Vos {recap.offertes} photo(s) offerte(s) sont déjà téléchargeables. </>}
            Touchez le cœur ♡ pour choisir des photos en plus ({formatEuros(prixUnitaireCentimes)} l’unité), puis validez votre sélection.
          </p>
        )}
        <p className="gc-petit">Galerie disponible jusqu’au {new Date(expireLe).toLocaleDateString('fr-FR')}.</p>
        {telechargeables > 0 && (
          <a className="btn btn--ghost btn--sm" href={`${base}/zip`} download>
            Tout télécharger ({telechargeables} photo{telechargeables > 1 ? 's' : ''}, ZIP)
          </a>
        )}
        {erreur && <p role="alert" className="gc-erreur">{erreur}</p>}
      </div>

      <ul className="gc-grille">
        {photos.map((p, i) => (
          <li key={p.id} className={p.selectionnee || p.offerte ? 'est-choisie' : ''}>
            <button className="gc-vignette" onClick={() => setOuverte(i)} aria-label={`Agrandir ${p.nom}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${base}/photo/${p.id}/miniature`}
                alt={p.nom}
                loading="lazy"
                width={p.largeur}
                height={p.hauteur}
                draggable={false}
                onContextMenu={bloquer}
              />
            </button>
            {etiquette(p) && <span className="gc-badge">{etiquette(p)}</span>}
            <Actions p={p} base={base} verrouillee={verrouillee} basculer={basculer} />
          </li>
        ))}
      </ul>

      {ouverte !== null && photos[ouverte] && (
        <PleinEcran
          photos={photos}
          index={ouverte}
          setIndex={setOuverte}
          base={base}
          verrouillee={verrouillee}
          basculer={basculer}
          etiquette={etiquette}
        />
      )}

      <div className="gc-barre" aria-live="polite">
        <span>
          {recap.offertes} offerte{recap.offertes > 1 ? 's' : ''} · {recap.supplements} en supplément
          {recap.supplements > 0 && <> = <strong>{formatEuros(recap.montantCentimes)}</strong></>}
        </span>
        {verrouillee ? (
          <span className="gc-petit">{payee ? 'Tout est débloqué' : 'Sélection validée'}</span>
        ) : (
          <button className="btn btn--primary btn--sm" onClick={() => confirmation.current?.showModal()}>
            Valider ma sélection
          </button>
        )}
      </div>

      <dialog ref={confirmation} className="gc-dialogue">
        <h2>Valider votre sélection ?</h2>
        <p>
          {recap.supplements > 0 ? (
            <>
              {recap.supplements} photo{recap.supplements > 1 ? 's' : ''} en supplément, soit <strong>{formatEuros(recap.montantCentimes)}</strong> à
              régler au photographe (virement ou sur place). Elles seront débloquées dès réception du paiement.
            </>
          ) : (
            <>Aucune photo en supplément : vous gardez vos {recap.offertes} photo(s) offerte(s).</>
          )}
        </p>
        <p className="gc-petit">Une fois validée, la sélection ne peut plus être modifiée (sauf en contactant le photographe).</p>
        <div className="btn-row">
          <button className="btn btn--ghost btn--sm" onClick={() => confirmation.current?.close()}>
            Revenir
          </button>
          <button className="btn btn--primary btn--sm" onClick={valider} disabled={envoi}>
            {envoi ? 'Envoi…' : 'Je valide'}
          </button>
        </div>
      </dialog>
    </div>
  )
}

function Actions({
  p,
  base,
  verrouillee,
  basculer,
}: {
  p: PhotoVue
  base: string
  verrouillee: boolean
  basculer: (p: PhotoVue) => void
}) {
  return (
    <div className="gc-actions">
      {p.telechargeable && (
        <a className="gc-rond" href={`${base}/photo/${p.id}/original`} download aria-label={`Télécharger ${p.nom} en HD`} title="Télécharger en HD">
          ↓
        </a>
      )}
      {!p.offerte && (
        <button
          className={`gc-rond gc-coeur${p.selectionnee ? ' est-actif' : ''}`}
          onClick={() => basculer(p)}
          disabled={verrouillee}
          aria-pressed={p.selectionnee}
          aria-label={p.selectionnee ? `Retirer ${p.nom} de ma sélection` : `Sélectionner ${p.nom}`}
          title={p.selectionnee ? 'Retirer' : 'Sélectionner'}
        >
          {p.selectionnee ? '♥' : '♡'}
        </button>
      )}
    </div>
  )
}

function PleinEcran({
  photos,
  index,
  setIndex,
  base,
  verrouillee,
  basculer,
  etiquette,
}: {
  photos: PhotoVue[]
  index: number
  setIndex: (i: number | null) => void
  base: string
  verrouillee: boolean
  basculer: (p: PhotoVue) => void
  etiquette: (p: PhotoVue) => string | null
}) {
  const p = photos[index]
  const depart = useRef<number | null>(null)
  const aller = useCallback((d: number) => setIndex((index + d + photos.length) % photos.length), [index, photos.length, setIndex])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowRight') aller(1)
      if (e.key === 'ArrowLeft') aller(-1)
    }
    document.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', touche)
      document.body.style.overflow = ''
    }
  }, [aller, setIndex])

  return (
    <div
      className="gc-plein"
      role="dialog"
      aria-modal="true"
      aria-label={p.nom}
      onTouchStart={(e) => (depart.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (depart.current === null) return
        const dx = e.changedTouches[0].clientX - depart.current
        if (Math.abs(dx) > 50) aller(dx < 0 ? 1 : -1)
        depart.current = null
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={p.id} src={`${base}/photo/${p.id}/apercu`} alt={p.nom} draggable={false} onContextMenu={bloquer} />
      <button className="gc-fermer gc-rond" onClick={() => setIndex(null)} aria-label="Fermer">
        ✕
      </button>
      <button className="gc-nav gc-nav--prec gc-rond" onClick={() => aller(-1)} aria-label="Photo précédente">
        ‹
      </button>
      <button className="gc-nav gc-nav--suiv gc-rond" onClick={() => aller(1)} aria-label="Photo suivante">
        ›
      </button>
      <div className="gc-plein-pied">
        <span>
          {index + 1} / {photos.length} · {p.nom}
          {etiquette(p) && <> · {etiquette(p)}</>}
        </span>
        <Actions p={p} base={base} verrouillee={verrouillee} basculer={basculer} />
      </div>
    </div>
  )
}
