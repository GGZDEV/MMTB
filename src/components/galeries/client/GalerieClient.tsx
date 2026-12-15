'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { calculerMontant, formatEuros, prixPour, type Tarif } from '@/lib/galeries/montant'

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
  tarif: Tarif
  verrouillee: boolean
  payee: boolean
  expireLe: string
}

const bloquer = (e: React.SyntheticEvent) => e.preventDefault()
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/* Icônes (traits simples, couleur du texte). */
const IconeTelecharger = ({ taille = 18 }: { taille?: number }) => (
  <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
  </svg>
)
const IconeCadeau = () => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 11h16v9H4zM2 7h20v4H2zM12 7v13M12 7c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z" />
  </svg>
)
const IconeCoeur = ({ plein }: { plein: boolean }) => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill={plein ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M12 20s-7-4.4-9-8.8C1.6 8 3.6 4.5 7 4.5c2 0 3.4 1 4.1 2.3h1.8C13.6 5.5 15 4.5 17 4.5c3.4 0 5.4 3.5 4 6.7-2 4.4-9 8.8-9 8.8z" />
  </svg>
)
const IconeCoche = ({ taille = 16 }: { taille?: number }) => (
  <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12l5 5L20 7" />
  </svg>
)
const IconeToutCocher = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M8 12l3 3 5-6" />
  </svg>
)

export function GalerieClient({ token, nomClient, photos: initiales, tarif, verrouillee, payee, expireLe }: Props) {
  const router = useRouter()
  const [photos, setPhotos] = useState(initiales)
  const [filtre, setFiltre] = useState<'toutes' | 'selection'>('toutes')
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const base = `/galerie/${token}`

  const offertes = photos.filter((p) => p.offerte)
  const ajoutables = photos.filter((p) => !p.offerte)
  const choisies = ajoutables.filter((p) => p.selectionnee)
  const recap = calculerMontant(photos, tarif)
  const n = tarif.offerteToutesLes
  const toutChoisi = ajoutables.length > 0 && choisies.length === ajoutables.length
  const toutLot = prixPour(ajoutables.length, tarif)

  // Une fois la sélection validée, seules les photos ajoutées restent affichées dans la 2e partie.
  const visibles = verrouillee || filtre === 'selection' ? choisies : ajoutables
  // Photos parcourues en plein écran : offertes puis celles de la 2e partie.
  const parcours = [...offertes, ...visibles]

  const enregistrer = useCallback(
    async (ids: number[], valeur: boolean) => {
      if (verrouillee || !ids.length) return
      const avant = photos
      setPhotos((l) => l.map((x) => (ids.includes(x.id) ? { ...x, selectionnee: valeur } : x)))
      setErreur('')
      const r = await fetch(`${base}/selection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoIds: ids, selectionnee: valeur }),
      }).catch(() => null)
      if (!r?.ok) {
        setPhotos(avant)
        setErreur(r?.status === 401 ? 'Session expirée : rechargez la page.' : 'Le choix n’a pas pu être enregistré. Réessayez.')
      }
    },
    [base, verrouillee, photos],
  )
  const basculer = useCallback((p: PhotoVue) => !p.offerte && enregistrer([p.id], !p.selectionnee), [enregistrer])
  const toutSelectionner = (valeur: boolean) =>
    enregistrer(ajoutables.filter((p) => p.selectionnee !== valeur).map((p) => p.id), valeur)

  async function valider() {
    setEnvoi(true)
    const r = await fetch(`${base}/valider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoIds: choisies.map((p) => p.id) }),
    }).catch(() => null)
    setEnvoi(false)
    confirmation.current?.close()
    if (r?.ok) router.refresh()
    else setErreur('La validation a échoué. Réessayez dans un instant.')
  }

  // Jauge du tarif dégressif : où en est le client dans le lot de N photos.
  const dansLeLot = !n || recap.supplements === 0 ? 0 : recap.supplements % n === 0 ? n : recap.supplements % n
  const restant = n ? n - (recap.supplements % n) : 0
  const incitation = !n
    ? ''
    : recap.supplements > 0 && recap.supplements % n === 0
      ? `Bravo, votre ${n}e photo est offerte !`
      : restant === 1
        ? 'Encore 1 photo : elle est offerte !'
        : `Encore ${pluriel(restant - 1, 'photo')} et la suivante est offerte.`
  const grille = n ? [1, n, 2 * n, 3 * n, 4 * n] : [1, 5, 10, 15, 20]

  const etapes = [
    offertes.length ? (
      <>
        Téléchargez vos <strong>{pluriel(offertes.length, 'photo')} offerte{offertes.length > 1 ? 's' : ''}</strong>
      </>
    ) : (
      <>Découvrez vos photos</>
    ),
    <>
      Touchez ♡ pour en <strong>ajouter</strong>
    </>,
    <>
      <strong>Validez</strong> votre sélection
    </>,
  ]
  const etapeCourante = verrouillee ? 4 : 2

  return (
    <div className="gc">
      <div className="gc-colonnes">
        <div className="gc-principal">
          <section className="gc-entree">
            <h1>
              La galerie de <em>{nomClient}</em>
            </h1>
            <ol className="gc-etapes">
              {etapes.map((texte, i) => (
                <li key={i}>
                  <span className={`gc-num ${i + 1 < etapeCourante ? 'est-fait' : i + 1 === etapeCourante ? 'est-courant' : ''}`}>
                    {i + 1 < etapeCourante ? <IconeCoche taille={14} /> : i + 1}
                  </span>
                  <span>{texte}</span>
                </li>
              ))}
            </ol>
            <p className="gc-doux gc-petit">Galerie disponible jusqu’au {new Date(expireLe).toLocaleDateString('fr-FR')}.</p>
            {erreur && (
              <p role="alert" className="gc-erreur">
                {erreur}
              </p>
            )}
          </section>

          {offertes.length > 0 && (
            <section className="gc-partie">
              <div className="gc-partie-tete">
                <h2>Vos photos offertes</h2>
                <a className="gc-bouton gc-bouton--contour" href={`${base}/zip?quoi=offertes`} download>
                  <IconeTelecharger /> Télécharger
                </a>
              </div>
              <p className="gc-doux gc-sous-titre">Incluses dans votre séance, téléchargeables en haute définition sans filigrane.</p>
              <ul className="gc-grille gc-grille--offertes">
                {offertes.map((p) => (
                  <li key={p.id} className="gc-tuile">
                    <Vignette p={p} base={base} ouvrir={() => setOuverte(parcours.indexOf(p))} />
                    <span className="gc-pastille gc-pastille--claire">
                      <IconeCadeau /> Offerte
                    </span>
                    <span className="gc-nom">{p.nom}</span>
                    <a className="gc-rond gc-rond--bas" href={`${base}/photo/${p.id}/original`} download aria-label={`Télécharger ${p.nom}`}>
                      <IconeTelecharger />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(!verrouillee || choisies.length > 0) && ajoutables.length > 0 && (
            <section className="gc-partie">
              <div className="gc-partie-tete gc-partie-tete--bas">
                <div>
                  <h2>{verrouillee ? 'Vos photos ajoutées' : 'Ajoutez des photos'}</h2>
                  <p className="gc-doux gc-sous-titre">
                    {verrouillee ? (
                      payee ? (
                        'Paiement reçu : elles sont téléchargeables en haute définition.'
                      ) : (
                        'En attente de paiement : elles seront téléchargeables dès réception.'
                      )
                    ) : n ? (
                      <>
                        Plus vous en prenez, plus c’est avantageux : <strong className="gc-accent">1 photo sur {n} offerte</strong>.
                      </>
                    ) : (
                      <>{formatEuros(tarif.prixUnitaireCentimes)} la photo.</>
                    )}
                  </p>
                </div>
                {verrouillee ? (
                  payee && (
                    <a className="gc-bouton gc-bouton--contour" href={`${base}/zip?quoi=ajoutees`} download>
                      <IconeTelecharger /> Télécharger
                    </a>
                  )
                ) : (
                  <div className="gc-outils">
                    <button
                      type="button"
                      className={`gc-bouton ${toutChoisi ? 'gc-bouton--contour-accent' : 'gc-bouton--accent'}`}
                      onClick={() => toutSelectionner(!toutChoisi)}
                    >
                      <IconeToutCocher /> {toutChoisi ? 'Tout désélectionner' : `Tout sélectionner (${ajoutables.length})`}
                    </button>
                    <div role="group" aria-label="Filtrer" className="gc-filtre">
                      <button type="button" aria-pressed={filtre === 'toutes'} onClick={() => setFiltre('toutes')}>
                        Toutes ({ajoutables.length})
                      </button>
                      <button type="button" aria-pressed={filtre === 'selection'} onClick={() => setFiltre('selection')}>
                        Ma sélection ({choisies.length})
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {visibles.length > 0 ? (
                <ul className="gc-grille gc-grille--ajout">
                  {visibles.map((p) => (
                    <li key={p.id} className={`gc-tuile${p.selectionnee ? ' est-choisie' : ''}`}>
                      <Vignette p={p} base={base} ouvrir={() => setOuverte(parcours.indexOf(p))} />
                      {p.selectionnee && !verrouillee && (
                        <span className="gc-coche" aria-hidden="true">
                          <IconeCoche />
                        </span>
                      )}
                      {verrouillee && !p.telechargeable && <span className="gc-pastille">En attente de paiement</span>}
                      <span className="gc-nom">{p.nom}</span>
                      {verrouillee ? (
                        p.telechargeable && (
                          <a className="gc-rond gc-rond--bas" href={`${base}/photo/${p.id}/original`} download aria-label={`Télécharger ${p.nom}`}>
                            <IconeTelecharger />
                          </a>
                        )
                      ) : (
                        <BoutonCoeur p={p} basculer={basculer} />
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="gc-vide">Aucune photo ajoutée pour l’instant. Touchez ♡ sur une photo pour l’ajouter.</p>
              )}
            </section>
          )}
        </div>

        <aside className="gc-commande" id="commande">
          <h2>Votre commande</h2>
          <div className="gc-ligne">
            <span>Photos offertes</span>
            <span>{recap.offertes}</span>
          </div>
          <div className="gc-ligne">
            <span>Photos ajoutées</span>
            <span>{recap.supplements}</span>
          </div>
          {recap.economieCentimes > 0 && (
            <div className="gc-ligne gc-accent">
              <span>Économie</span>
              <span>− {formatEuros(recap.economieCentimes)}</span>
            </div>
          )}
          <div className="gc-trait" />
          <div className="gc-ligne gc-ligne--total">
            <span>{verrouillee && !payee && recap.montantCentimes > 0 ? 'À régler' : 'Total'}</span>
            <span className="gc-total">{formatEuros(recap.montantCentimes)}</span>
          </div>

          {verrouillee ? (
            <div className="gc-encart">
              <p>
                {payee
                  ? 'Paiement reçu, merci ! Toutes vos photos sont téléchargeables.'
                  : recap.montantCentimes > 0
                    ? `Sélection validée, merci ! Réglez ${formatEuros(recap.montantCentimes)} au photographe (virement ou sur place) : vos photos ajoutées seront débloquées dès réception.`
                    : 'Sélection validée, merci ! Vos photos offertes sont téléchargeables.'}
              </p>
              {payee && recap.supplements + recap.offertes > 0 && (
                <a className="gc-bouton gc-bouton--accent gc-bouton--large" href={`${base}/zip`} download>
                  <IconeTelecharger /> Tout télécharger
                </a>
              )}
            </div>
          ) : (
            <>
              {n > 0 && (
                <div className="gc-encart">
                  <div className="gc-jauge" aria-hidden="true">
                    {Array.from({ length: n }, (_, i) => (
                      <div key={i} className={i < dansLeLot ? 'est-plein' : i === n - 1 ? 'est-cadeau' : ''} />
                    ))}
                  </div>
                  <p>{incitation}</p>
                </div>
              )}

              {!toutChoisi && ajoutables.length > 1 && (
                <button type="button" className="gc-offre" onClick={() => toutSelectionner(true)}>
                  <strong>Toute la galerie : {formatEuros(toutLot.montantCentimes)}</strong>
                  <span>
                    {toutLot.gratuites > 0
                      ? `Les ${ajoutables.length} photos, dont ${toutLot.gratuites} offerte${toutLot.gratuites > 1 ? 's' : ''}. Vous économisez ${formatEuros(toutLot.montantSansRemiseCentimes - toutLot.montantCentimes)}.`
                      : `Les ${ajoutables.length} photos.`}
                  </span>
                </button>
              )}

              {choisies.length > 0 ? (
                <button type="button" className="gc-bouton gc-bouton--accent gc-bouton--large" onClick={() => confirmation.current?.showModal()}>
                  Valider ma sélection
                </button>
              ) : (
                <>
                  <button type="button" className="gc-bouton gc-bouton--pointille gc-bouton--large" disabled>
                    Aucune photo ajoutée
                  </button>
                  <button type="button" className="gc-lien" onClick={() => confirmation.current?.showModal()}>
                    Terminer sans ajouter de photo
                  </button>
                </>
              )}

              <details className="gc-tarifs">
                <summary>Voir les tarifs</summary>
                <div>
                  {grille.map((q) => (
                    <span key={q} className="gc-tarif-ligne">
                      <span>{pluriel(q, 'photo')}</span>
                      <span>{formatEuros(prixPour(q, tarif).montantCentimes)}</span>
                    </span>
                  ))}
                </div>
              </details>
            </>
          )}
        </aside>
      </div>

      {/* Mobile : rappel permanent du total et du bouton de validation. */}
      {!verrouillee && (
        <div className="gc-barre" aria-live="polite">
          <span>
            {pluriel(recap.supplements, 'photo')} ajoutée{recap.supplements > 1 ? 's' : ''}
            <br />
            <strong>{formatEuros(recap.montantCentimes)}</strong>
            {recap.economieCentimes > 0 && <small> (− {formatEuros(recap.economieCentimes)})</small>}
          </span>
          <button
            type="button"
            className="gc-bouton gc-bouton--accent"
            onClick={() => (choisies.length ? confirmation.current?.showModal() : document.getElementById('commande')?.scrollIntoView({ behavior: 'smooth' }))}
          >
            {choisies.length ? 'Valider' : 'Ma commande'}
          </button>
        </div>
      )}

      {ouverte !== null && parcours[ouverte] && (
        <PleinEcran photos={parcours} index={ouverte} setIndex={setOuverte} base={base} verrouillee={verrouillee} basculer={basculer} />
      )}

      <dialog ref={confirmation} className="gc-dialogue">
        <h2>Valider votre sélection ?</h2>
        <p>
          {recap.supplements > 0 ? (
            <>
              {pluriel(recap.supplements, 'photo')} ajoutée{recap.supplements > 1 ? 's' : ''}
              {recap.gratuites > 0 && <> (dont {recap.gratuites} offerte{recap.gratuites > 1 ? 's' : ''})</>}, soit{' '}
              <strong>{formatEuros(recap.montantCentimes)}</strong> à régler au photographe (virement ou sur place). Elles seront débloquées dès réception du paiement.
            </>
          ) : (
            <>Aucune photo ajoutée : vous gardez vos {pluriel(recap.offertes, 'photo')} offerte{recap.offertes > 1 ? 's' : ''}.</>
          )}
        </p>
        <p className="gc-doux gc-petit">Une fois validée, la sélection ne peut plus être modifiée (sauf en contactant le photographe).</p>
        <div className="gc-dialogue-actions">
          <button type="button" className="gc-bouton gc-bouton--contour" onClick={() => confirmation.current?.close()}>
            Revenir
          </button>
          <button type="button" className="gc-bouton gc-bouton--accent" onClick={valider} disabled={envoi}>
            {envoi ? 'Envoi…' : 'Je valide'}
          </button>
        </div>
      </dialog>
    </div>
  )
}

function Vignette({ p, base, ouvrir }: { p: PhotoVue; base: string; ouvrir: () => void }) {
  return (
    <button type="button" className="gc-vignette" onClick={ouvrir} aria-label={`Agrandir ${p.nom}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${base}/photo/${p.id}/miniature${p.telechargeable ? '?v=propre' : ''}`} alt="" loading="lazy" width={p.largeur} height={p.hauteur} draggable={false} onContextMenu={bloquer} />
    </button>
  )
}

function BoutonCoeur({ p, basculer, classe = 'gc-rond--haut' }: { p: PhotoVue; basculer: (p: PhotoVue) => void; classe?: string }) {
  return (
    <button
      type="button"
      className={`gc-rond gc-rond--coeur ${classe}${p.selectionnee ? ' est-actif' : ''}`}
      onClick={() => basculer(p)}
      aria-pressed={p.selectionnee}
      aria-label={p.selectionnee ? `Retirer ${p.nom} de la sélection` : `Ajouter ${p.nom}`}
    >
      <IconeCoeur plein={p.selectionnee} />
    </button>
  )
}

function PleinEcran({
  photos,
  index,
  setIndex,
  base,
  verrouillee,
  basculer,
}: {
  photos: PhotoVue[]
  index: number
  setIndex: (i: number | null) => void
  base: string
  verrouillee: boolean
  basculer: (p: PhotoVue) => void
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

  const etat = p.offerte ? 'Offerte' : p.selectionnee ? (verrouillee && !p.telechargeable ? 'En attente de paiement' : 'Ajoutée') : null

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
      <img key={p.id} src={`${base}/photo/${p.id}/apercu${p.telechargeable ? '?v=propre' : ''}`} alt={p.nom} draggable={false} onContextMenu={bloquer} />
      <button type="button" className="gc-fermer gc-rond" onClick={() => setIndex(null)} aria-label="Fermer">
        ✕
      </button>
      {photos.length > 1 && (
        <>
          <button type="button" className="gc-nav gc-nav--prec gc-rond" onClick={() => aller(-1)} aria-label="Photo précédente">
            ‹
          </button>
          <button type="button" className="gc-nav gc-nav--suiv gc-rond" onClick={() => aller(1)} aria-label="Photo suivante">
            ›
          </button>
        </>
      )}
      <div className="gc-plein-pied">
        <span>
          {index + 1} / {photos.length} · {p.nom}
          {etat && <> · {etat}</>}
        </span>
        <span className="gc-plein-actions">
          {p.telechargeable && (
            <a className="gc-rond" href={`${base}/photo/${p.id}/original`} download aria-label={`Télécharger ${p.nom}`}>
              <IconeTelecharger />
            </a>
          )}
          {!p.offerte && !verrouillee && <BoutonCoeur p={p} basculer={basculer} classe="" />}
        </span>
      </div>
    </div>
  )
}
