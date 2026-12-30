'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

import { defilerVers } from '@/lib/defiler'
import type { ChoixSeance } from '@/lib/reservation'

type CalFn = ((...args: unknown[]) => void) & {
  loaded?: boolean
  ns?: Record<string, unknown>
  q?: unknown[]
}

declare global {
  interface Window {
    Cal?: CalFn
  }
}

/** Réglages d'affichage communs : thème sombre, vue « mois ». */
const CONFIG = { layout: 'month_view', theme: 'dark' } as const

/** Éclaircit une couleur #rrggbb (mélange avec du blanc) : sert au survol des boutons Cal. */
function eclaircir(hex: string, part = 0.14): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  const canal = (decalage: number) => {
    const v = (n >> decalage) & 255
    return Math.round(v + (255 - v) * part)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${canal(16)}${canal(8)}${canal(0)}`
}

/**
 * Couleurs du site transmises à Cal (variables CSS de Cal) : l'agenda se fond dans la carte
 * « Réservons votre séance », sans bloc noir ni blanc.
 */
function couleursCal(accent: string) {
  return {
    'cal-brand': accent,
    'cal-brand-emphasis': eclaircir(accent),
    'cal-brand-text': '#16110e',
    'cal-brand-subtle': '#3a2c23',
    // Fonds : même brun que les cartes du site
    'cal-bg': '#2a1f19',
    'cal-bg-emphasis': '#3a2c23',
    'cal-bg-subtle': '#30241d',
    'cal-bg-muted': '#2a1f19',
    'cal-bg-inverted': '#efe4d8',
    // Textes
    'cal-text': '#efe4d8',
    'cal-text-emphasis': '#f6ece1',
    'cal-text-subtle': '#cbbbaa',
    'cal-text-muted': '#b5a492',
    'cal-text-inverted': '#16110e',
    // Traits
    'cal-border': '#3a2c23',
    'cal-border-emphasis': '#4a3b31',
    'cal-border-subtle': '#2e241e',
    'cal-border-booker': '#3a2c23',
    'cal-border-booker-width': '1px',
  }
}

/** Variables posées sur le conteneur du site (même nom que chez Cal, pour nos propres styles). */
function varsConteneur(accent: string): CSSProperties {
  return {
    ['--cal-brand' as string]: accent,
    ['--cal-brand-emphasis' as string]: eclaircir(accent),
  }
}

/**
 * Charge le script d'intégration de Cal (Cal.com ou votre instance auto-hébergée) une seule fois.
 * Reprend le chargeur officiel de Cal, en version lisible : les appels faits avant le chargement
 * sont mis en file d'attente puis exécutés par le script.
 */
function loadCal(origin: string): CalFn {
  if (!window.Cal) {
    const queue: unknown[] = []
    const cal = ((...args: unknown[]) => {
      queue.push(args)
    }) as CalFn
    cal.q = queue
    cal.ns = {}
    window.Cal = cal
    const s = document.createElement('script')
    s.src = `${origin}/embed/embed.js`
    s.async = true
    document.head.appendChild(s)
    cal('init', { origin })
  }
  return window.Cal
}

/** Apparence commune : thème sombre et couleurs du site (y compris si Cal repasse en clair). */
function styleCal(cal: CalFn, accent: string, sansDetails = false) {
  const couleurs = couleursCal(accent)
  cal('ui', {
    theme: 'dark',
    hideEventTypeDetails: sansDetails,
    layout: 'month_view',
    cssVarsPerTheme: { dark: couleurs, light: couleurs },
  })
}

/** Bouton qui ouvre l'agenda Cal dans une fenêtre par-dessus le site. */
export function CalButton({
  origin,
  link,
  label,
  accent,
}: {
  origin: string
  link: string
  label: string
  accent: string
}) {
  useEffect(() => {
    styleCal(loadCal(origin), accent)
  }, [origin, accent])

  return (
    <button
      type="button"
      className="btn btn--ghost cal-bouton"
      style={varsConteneur(accent)}
      data-cal-link={link}
      data-cal-config={JSON.stringify(CONFIG)}
    >
      {label}
    </button>
  )
}

/** Agenda / formulaire Cal affiché directement dans la page. */
export function CalInline({
  origin,
  link,
  accent,
  sansDetails = false,
}: {
  origin: string
  link: string
  accent: string
  /** Masque la fiche de l'événement (titre, durée) quand la séance est déjà affichée à côté. */
  sansDetails?: boolean
}) {
  const id = `cal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  useEffect(() => {
    const cal = loadCal(origin)
    styleCal(cal, accent, sansDetails)
    cal('inline', {
      elementOrSelector: `#${id}`,
      calLink: link,
      config: CONFIG,
    })
  }, [origin, link, accent, id, sansDetails])

  return (
    <div className="cal-inline" style={varsConteneur(accent)}>
      <div id={id} className="cal-inline__frame" />
      <noscript>
        <a className="btn btn--primary" href={`${origin}/${link}`}>
          Ouvrir le formulaire de réservation
        </a>
      </noscript>
    </div>
  )
}

/**
 * Réservation en deux temps : la famille choisit d'abord sa séance, puis l'agenda Cal de
 * cette séance s'affiche juste en dessous (plus besoin de passer par le profil dans Cal).
 */
export function CalChoix({
  origin,
  accent,
  choix,
  initial,
}: {
  origin: string
  accent: string
  choix: ChoixSeance[]
  initial?: string
}) {
  const [choisi, setChoisi] = useState<string | null>(
    choix.find((c) => c.slug === initial)?.slug ?? (choix.length === 1 ? choix[0].slug : null),
  )
  const bloc = useRef<HTMLDivElement>(null)
  const seance = choix.find((c) => c.slug === choisi)

  const choisir = (slug: string) => {
    setChoisi(slug)
    // L'agenda apparaît sous les choix : on cadre « choix + agenda » dans l'écran.
    requestAnimationFrame(() => bloc.current && defilerVers(bloc.current))
  }

  return (
    <div
      className={`cal-choix${choix.length > 1 ? ' cal-choix--colonnes' : ''}`}
      ref={bloc}
      data-ancre-cible={seance && choix.length > 1 ? 'prioritaire' : undefined}
    >
      {choix.length > 1 && (
        <fieldset className="cal-choix__liste">
          <legend className="cal-choix__titre">
            <span className="cal-choix__num">1</span> Quelle séance souhaitez-vous&nbsp;?
          </legend>
          {choix.map((c) => (
            <button
              key={c.slug}
              type="button"
              className="cal-choix__option"
              aria-pressed={c.slug === choisi}
              onClick={() => choisir(c.slug)}
            >
              <strong>{c.titre}</strong>
              {c.detail && <span>{c.detail}</span>}
            </button>
          ))}
        </fieldset>
      )}
      <div className="cal-choix__agenda">
        {seance ? (
          <>
            {choix.length > 1 && (
              <p className="cal-choix__titre">
                <span className="cal-choix__num">2</span> Choisissez votre créneau —{' '}
                <em>{seance.titre}</em>
              </p>
            )}
            <CalInline
              key={seance.lien}
              origin={origin}
              link={seance.lien}
              accent={accent}
              sansDetails={choix.length > 1}
            />
          </>
        ) : (
          <p className="cal-choix__attente">
            Choisissez une séance pour voir les créneaux disponibles.
          </p>
        )}
      </div>
    </div>
  )
}
