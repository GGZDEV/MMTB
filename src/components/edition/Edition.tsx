'use client'

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type PointerEvent as PE, useCallback, useEffect, useRef, useState } from 'react'

import type { Cadrage } from '@/lib/cadrage'

/**
 * Mode édition des photos de l'accueil (adresse « /?edition », comptes connectés seulement).
 * - Tiroir « Mes photos » : on y dépose plusieurs photos d'un coup (elles vont dans la bibliothèque).
 * - On glisse une photo du tiroir sur un cadre, ou on clique sur un cadre puis sur une photo.
 * - On peut aussi glisser un cadre sur un autre pour échanger les deux photos.
 * - « Recadrer » : on déplace la photo dans son cadre et on zoome.
 */

type MediaDoc = { id: number; alt?: string; url?: string; width?: number; height?: number; sizes?: { thumbnail?: { url?: string | null } } }

const TYPE_MEDIA = 'application/x-mmtb-media'
const TYPE_CADRE = 'application/x-mmtb-cadre'

const sansDomaine = (url?: string | null) => (url ? url.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, '') : '')
const vignette = (m: MediaDoc) => sansDomaine(m.sizes?.thumbnail?.url || m.url)
const cadreDe = (el: EventTarget | null) => (el instanceof Element ? (el.closest('[data-slot]') as HTMLElement | null) : null)
const nomPropre = (nom: string) =>
  nom
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim() || 'Photo'

async function appeler(corps: Record<string, unknown>) {
  const res = await fetch('/api/edition-photos', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  })
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { erreur?: string }).erreur || 'L’enregistrement a échoué.')
}

/** Bouton discret affiché aux comptes connectés pour passer en mode édition. */
export function BoutonEdition() {
  return (
    <Link href="/?edition" className="edition-entree">
      ✎ Modifier les photos
    </Link>
  )
}

export function Edition() {
  const router = useRouter()
  const [medias, setMedias] = useState<MediaDoc[]>([])
  const [ouvert, setOuvert] = useState(true)
  const [choisi, setChoisi] = useState<HTMLElement | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState<{ fait: number; total: number } | null>(null)
  const [survol, setSurvol] = useState(false)
  const [recadrage, setRecadrage] = useState<{ slot: string; src: string; ratio: number; depart: Cadrage } | null>(null)
  const fichierRef = useRef<HTMLInputElement>(null)

  const charger = useCallback(
    () =>
      fetch('/api/media?limit=500&sort=-createdAt&depth=0', { credentials: 'include' })
        .then((res) => (res.ok ? (res.json() as Promise<{ docs: MediaDoc[] }>) : null))
        .then((data) => data && setMedias(data.docs)),
    [],
  )

  useEffect(() => {
    void charger()
  }, [charger])

  const agir = useCallback(
    async (corps: Record<string, unknown>[], texte: string) => {
      setMessage('Enregistrement…')
      try {
        for (const c of corps) await appeler(c)
        setMessage(texte)
        router.refresh()
      } catch (e) {
        setMessage((e as Error).message)
      }
    },
    [router],
  )

  /** Envoie des fichiers dans la bibliothèque. Renvoie les photos créées. */
  const envoyer = useCallback(
    async (fichiers: File[]): Promise<MediaDoc[]> => {
      const images = fichiers.filter((f) => f.type.startsWith('image/'))
      if (!images.length) return []
      const crees: MediaDoc[] = []
      let fait = 0
      setEnvoi({ fait, total: images.length })
      // Une par une : deux envois simultanés du même nom de fichier se gêneraient. Un nouvel essai si échec.
      for (const f of images) {
        for (let essai = 0; essai < 2; essai++) {
          const form = new FormData()
          form.append('file', f)
          form.append('_payload', JSON.stringify({ alt: nomPropre(f.name) }))
          const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body: form }).catch(() => null)
          if (res?.ok) {
            crees.push(((await res.json()) as { doc: MediaDoc }).doc)
            break
          }
        }
        setEnvoi({ fait: ++fait, total: images.length })
      }
      setEnvoi(null)
      const rates = images.length - crees.length
      setMessage(rates ? `${crees.length} photo(s) ajoutée(s), ${rates} en échec.` : `${crees.length} photo(s) ajoutée(s).`)
      await charger()
      return crees
    },
    [charger],
  )

  const placer = useCallback(
    async (slot: string, mediaId: number) => {
      await agir([{ action: 'placer', slot, mediaId }], 'Photo mise en place.')
      // Un cadre vide de la galerie devient une nouvelle photo (autre emplacement) : on le désélectionne.
      if (slot.startsWith('accueil-galerie')) setChoisi(null)
    },
    [agir],
  )

  // Clics et glisser-déposer sur les cadres de la page (écoute globale : les cadres changent à chaque mise à jour).
  useEffect(() => {
    const surClic = (e: MouseEvent) => {
      const cadre = cadreDe(e.target)
      if (!cadre) return
      // Pas de lien ni d'agrandissement en mode édition : on choisit le cadre.
      e.preventDefault()
      e.stopPropagation()
      setChoisi(cadre)
      setOuvert(true)
    }
    const surAppui = (e: PointerEvent) => {
      const cadre = cadreDe(e.target)
      if (cadre) cadre.draggable = Boolean(cadre.dataset.media)
    }
    const surDebut = (e: DragEvent) => {
      const cadre = cadreDe(e.target)
      if (!cadre?.dataset.media || !e.dataTransfer) return
      e.dataTransfer.setData(TYPE_CADRE, cadre.dataset.slot!)
      e.dataTransfer.setData(TYPE_MEDIA, cadre.dataset.media)
      e.dataTransfer.effectAllowed = 'move'
    }
    const surSurvol = (e: DragEvent) => {
      const cadre = cadreDe(e.target)
      document.querySelectorAll('.edition-cible').forEach((c) => c !== cadre && c.classList.remove('edition-cible'))
      if (!cadre) return
      e.preventDefault()
      cadre.classList.add('edition-cible')
    }
    const surDepot = (e: DragEvent) => {
      const cadre = cadreDe(e.target)
      document.querySelectorAll('.edition-cible').forEach((c) => c.classList.remove('edition-cible'))
      if (!cadre || !e.dataTransfer) return
      e.preventDefault()
      const slot = cadre.dataset.slot!
      const depuis = e.dataTransfer.getData(TYPE_CADRE)
      const media = Number(e.dataTransfer.getData(TYPE_MEDIA))
      if (depuis && depuis !== slot) {
        // Échange de deux cadres.
        const autre = Number(cadre.dataset.media)
        void agir(
          [{ action: 'placer', slot, mediaId: media }, autre ? { action: 'placer', slot: depuis, mediaId: autre } : { action: 'retirer', slot: depuis }],
          'Photos échangées.',
        )
      } else if (!depuis && media) {
        void placer(slot, media)
      } else if (e.dataTransfer.files.length) {
        // Fichier déposé directement depuis l'ordinateur sur un cadre.
        void envoyer([...e.dataTransfer.files]).then((crees) => crees[0] && placer(slot, crees[0].id))
      }
    }
    document.addEventListener('click', surClic, true)
    document.addEventListener('pointerdown', surAppui, true)
    document.addEventListener('dragstart', surDebut, true)
    document.addEventListener('dragover', surSurvol, true)
    document.addEventListener('drop', surDepot, true)
    return () => {
      document.removeEventListener('click', surClic, true)
      document.removeEventListener('pointerdown', surAppui, true)
      document.removeEventListener('dragstart', surDebut, true)
      document.removeEventListener('dragover', surSurvol, true)
      document.removeEventListener('drop', surDepot, true)
    }
  }, [agir, envoyer, placer])

  // Le cadre choisi est mis en évidence (et retrouvé après une mise à jour de la page).
  const slotChoisi = choisi?.dataset.slot
  useEffect(() => {
    document.querySelectorAll('.edition-choisi').forEach((c) => c.classList.remove('edition-choisi'))
    if (slotChoisi) document.querySelector(`[data-slot="${slotChoisi}"]`)?.classList.add('edition-choisi')
  })

  const cadreActuel = () => (slotChoisi ? (document.querySelector(`[data-slot="${slotChoisi}"]`) as HTMLElement | null) : null)

  const ouvrirRecadrage = () => {
    const cadre = cadreActuel()
    const img = cadre?.querySelector('img')
    if (!cadre || !img) return
    const r = cadre.getBoundingClientRect()
    const [x, y] = (img.style.objectPosition || '50% 50%').split(' ').map((v) => parseFloat(v))
    const zoom = parseFloat(/scale\(([\d.]+)\)/.exec(img.style.transform)?.[1] ?? '1')
    setRecadrage({ slot: cadre.dataset.slot!, src: img.currentSrc || img.src, ratio: r.width / r.height, depart: { x: x || 50, y: y || 50, zoom } })
  }

  const enCours = envoi ? `Envoi ${envoi.fait} / ${envoi.total}…` : null

  return (
    <div className="edition">
      <div className="edition-barre" role="region" aria-label="Mode édition des photos">
        <strong>Mode édition des photos</strong>
        <span className="edition-barre__aide">Glissez une photo sur un cadre, ou cliquez sur un cadre puis sur une photo.</span>
        <button type="button" className="edition-btn" onClick={() => setOuvert((o) => !o)}>
          {ouvert ? 'Cacher mes photos' : 'Mes photos'}
        </button>
        <Link href="/" className="edition-btn edition-btn--plein">
          Terminer
        </Link>
      </div>

      {ouvert && (
        <aside className="edition-tiroir" aria-label="Mes photos">
          {slotChoisi ? (
            <div className="edition-choix">
              <p>
                <strong>Cadre choisi.</strong> Cliquez sur une photo ci-dessous pour l’y mettre.
              </p>
              <div className="edition-choix__actions">
                {cadreActuel()?.dataset.media ? (
                  <>
                    <button type="button" className="edition-btn edition-btn--plein" onClick={ouvrirRecadrage}>
                      Recadrer
                    </button>
                    <button
                      type="button"
                      className="edition-btn"
                      onClick={() => void agir([{ action: 'retirer', slot: slotChoisi }], 'Photo retirée.')}
                    >
                      Retirer
                    </button>
                  </>
                ) : null}
                <button type="button" className="edition-btn" onClick={() => setChoisi(null)}>
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <p className="edition-tiroir__aide">Choisissez d’abord un cadre sur la page, ou glissez directement une photo dessus.</p>
          )}

          <div
            className={`edition-depot${survol ? ' edition-depot--survol' : ''}`}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault()
                setSurvol(true)
              }
            }}
            onDragLeave={() => setSurvol(false)}
            onDrop={(e) => {
              e.preventDefault()
              setSurvol(false)
              void envoyer([...e.dataTransfer.files])
            }}
            onClick={() => fichierRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fichierRef.current?.click()}
          >
            {enCours ?? (
              <>
                <strong>Déposez vos photos ici</strong>
                <span>plusieurs à la fois · ou cliquez pour les choisir</span>
              </>
            )}
            <input
              ref={fichierRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                void envoyer([...(e.target.files ?? [])])
                e.target.value = ''
              }}
            />
          </div>

          {message && (
            <p className="edition-message" role="status">
              {message}
            </p>
          )}

          <div className="edition-grille">
            {medias.map((m) => (
              <button
                key={m.id}
                type="button"
                className="edition-vignette"
                draggable
                title={m.alt}
                onDragStart={(e) => {
                  e.dataTransfer.setData(TYPE_MEDIA, String(m.id))
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => (slotChoisi ? void placer(slotChoisi, m.id) : setMessage('Choisissez d’abord un cadre sur la page.'))}
              >
                <img src={vignette(m)} alt={m.alt ?? ''} loading="lazy" draggable={false} />
              </button>
            ))}
            {!medias.length && <p className="edition-tiroir__aide">Aucune photo pour l’instant.</p>}
          </div>
        </aside>
      )}

      {recadrage && (
        <Recadrage
          {...recadrage}
          onFermer={() => setRecadrage(null)}
          onValider={(c) => {
            setRecadrage(null)
            void agir([{ action: 'cadrer', slot: recadrage.slot, cadrage: c }], 'Cadrage enregistré.')
          }}
        />
      )}
    </div>
  )
}

/** Fenêtre de recadrage : on fait glisser la photo dans le cadre, et un curseur règle le zoom. */
function Recadrage({
  src,
  ratio,
  depart,
  onFermer,
  onValider,
}: {
  src: string
  ratio: number
  depart: Cadrage
  onFermer: () => void
  onValider: (c: Cadrage) => void
}) {
  const [c, setC] = useState<Cadrage>(depart)
  const [naturel, setNaturel] = useState<{ w: number; h: number } | null>(null)
  const cadreRef = useRef<HTMLDivElement>(null)
  const glisse = useRef<{ px: number; py: number; c: Cadrage } | null>(null)

  // Taille du cadre d'aperçu : même forme que le vrai cadre, dans la fenêtre.
  const maxL = Math.min(720, typeof window !== 'undefined' ? window.innerWidth - 48 : 720)
  const maxH = typeof window !== 'undefined' ? window.innerHeight * 0.6 : 480
  const largeur = Math.min(maxL, maxH * ratio)
  const hauteur = largeur / ratio

  useEffect(() => {
    const touche = (e: KeyboardEvent) => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [onFermer])

  const bouger = (e: PE<HTMLDivElement>) => {
    const g = glisse.current
    if (!g) return
    // Débordement de la photo hors du cadre (en pixels), pour que la photo suive le doigt.
    const echelle = naturel ? Math.max(largeur / naturel.w, hauteur / naturel.h) : 1
    const debX = Math.max((naturel ? naturel.w * echelle : largeur) * g.c.zoom - largeur, 1)
    const debY = Math.max((naturel ? naturel.h * echelle : hauteur) * g.c.zoom - hauteur, 1)
    const x = Math.min(100, Math.max(0, g.c.x - ((e.clientX - g.px) / debX) * 100))
    const y = Math.min(100, Math.max(0, g.c.y - ((e.clientY - g.py) / debY) * 100))
    setC({ ...g.c, x, y })
  }

  return (
    <div className="edition-modale" role="dialog" aria-modal="true" aria-label="Recadrer la photo">
      <div className="edition-modale__boite">
        <h2>Recadrer la photo</h2>
        <p className="edition-tiroir__aide">Faites glisser la photo pour choisir ce qui se voit. Le curseur sert à zoomer.</p>
        <div
          ref={cadreRef}
          className="edition-recadrage"
          style={{ width: largeur, height: hauteur }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            glisse.current = { px: e.clientX, py: e.clientY, c }
          }}
          onPointerMove={bouger}
          onPointerUp={() => (glisse.current = null)}
          onPointerCancel={() => (glisse.current = null)}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setNaturel({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={{
              objectFit: 'cover',
              objectPosition: `${c.x}% ${c.y}%`,
              transform: `scale(${c.zoom})`,
              transformOrigin: `${c.x}% ${c.y}%`,
            }}
          />
        </div>
        <label className="edition-zoom">
          Zoom
          <input type="range" min={1} max={3} step={0.01} value={c.zoom} onChange={(e) => setC({ ...c, zoom: Number(e.target.value) })} />
        </label>
        <div className="edition-choix__actions">
          <button type="button" className="edition-btn" onClick={() => setC({ x: 50, y: 50, zoom: 1 })}>
            Recentrer
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" className="edition-btn" onClick={onFermer}>
            Annuler
          </button>
          <button type="button" className="edition-btn edition-btn--plein" onClick={() => onValider(c)}>
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  )
}
