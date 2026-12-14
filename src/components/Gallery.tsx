'use client'

import Image from 'next/image'
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type GalleryItem = {
  id: string | number
  src?: string | null
  /** Version 1920 px déjà prête, affichée telle quelle dans l'agrandissement. */
  full?: string | null
  alt: string
  caption?: string | null
  category?: string | null
  tall?: boolean
  focal?: string
  tone: string
  placeholder: string
  /** Style de l'image (cadrage), s'il y en a un. */
  imgStyle?: CSSProperties
  /** Emplacement modifiable en mode édition. */
  slot?: string
  mediaId?: number
}

type Props = {
  items: GalleryItem[]
  categories: string[]
  heading: string
  headingId?: string
  /** Titre lu par les lecteurs d’écran mais non affiché. */
  headingHidden?: boolean
}

/** Galerie filtrable avec agrandissement plein écran (flèches du clavier, Échap pour fermer). */
export function Gallery({ items, categories, heading, headingId, headingHidden }: Props) {
  const [filter, setFilter] = useState('Tout')
  const [index, setIndex] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const visible = useMemo(
    () => (filter === 'Tout' ? items : items.filter((i) => i.category === filter)),
    [items, filter],
  )
  const viewable = useMemo(() => visible.filter((i) => i.src), [visible])

  const openAt = (item: GalleryItem) => {
    const i = viewable.findIndex((v) => v.id === item.id)
    if (i >= 0) setIndex(i)
  }

  const close = useCallback(() => setIndex(null), [])
  const step = useCallback(
    (d: number) => setIndex((i) => (i === null ? i : (i + d + viewable.length) % viewable.length)),
    [viewable.length],
  )

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (index !== null && !dlg.open) dlg.showModal()
    if (index === null && dlg.open) dlg.close()
  }, [index])

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [index, step])

  const current = index !== null ? viewable[index] : null
  const filters = ['Tout', ...categories]

  return (
    <>
      <div className="section-head">
        <h2 className={headingHidden ? "sr-only" : "h2"} id={headingId}>
          {heading}
        </h2>
        {categories.length > 0 && (
          <div className="filters" role="group" aria-label="Filtrer la galerie">
            {filters.map((f) => (
              <button key={f} type="button" className="filter" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f}
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="empty">Pas encore de photo dans cette catégorie.</p>
      ) : (
        <div className="gallery">
          {visible.map((item) => {
            const cls = `gallery__item ${item.tall ? 'gallery__item--tall' : ''}`
            const inner = (
              <div className="photo" style={{ background: item.tone }} data-slot={item.slot} data-media={item.slot ? item.mediaId : undefined}>
                {item.src ? (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    quality={90}
                    draggable={false}
                    style={item.imgStyle ?? { objectFit: 'cover', objectPosition: item.focal }}
                  />
                ) : (
                  <span className="photo__label">{item.placeholder}</span>
                )}
              </div>
            )
            return item.src ? (
              <button key={item.id} type="button" className={cls} onClick={() => openAt(item)} aria-label={`Agrandir : ${item.alt}`}>
                {inner}
              </button>
            ) : (
              <div key={item.id} className={cls} style={{ cursor: 'default' }}>
                {inner}
              </div>
            )
          })}
        </div>
      )}

      <dialog ref={dialogRef} className="lightbox" aria-label="Photo agrandie" onClose={close}>
        {current?.src && (
          <>
            <div className="lightbox__stage">
              <Image
                key={current.src}
                src={current.full || current.src}
                alt={current.alt}
                fill
                sizes="100vw"
                unoptimized={Boolean(current.full)}
                draggable={false}
                style={{ objectFit: 'contain' }}
              />
            </div>
            <p className="lightbox__caption">
              {current.caption || current.alt}
              {viewable.length > 1 && ` · ${index! + 1} / ${viewable.length}`}
            </p>
            <button type="button" className="lightbox__btn lightbox__close" onClick={close} aria-label="Fermer">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            {viewable.length > 1 && (
              <>
                <button type="button" className="lightbox__btn lightbox__prev" onClick={() => step(-1)} aria-label="Photo précédente">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button type="button" className="lightbox__btn lightbox__next" onClick={() => step(1)} aria-label="Photo suivante">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  )
}
