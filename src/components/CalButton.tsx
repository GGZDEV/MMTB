'use client'

import { useEffect, useId } from 'react'

type CalFn = ((...args: unknown[]) => void) & { loaded?: boolean; ns?: Record<string, unknown>; q?: unknown[] }

declare global {
  interface Window {
    Cal?: CalFn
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

/** Réglages d'apparence communs : thème sombre et couleur d'accent du site. */
function styleCal(cal: CalFn, accent: string) {
  cal('ui', {
    theme: 'dark',
    hideEventTypeDetails: false,
    layout: 'month_view',
    cssVarsPerTheme: { dark: { 'cal-brand': accent }, light: { 'cal-brand': accent } },
  })
}

/** Bouton qui ouvre l'agenda Cal dans une fenêtre par-dessus le site. */
export function CalButton({ origin, link, label, accent }: { origin: string; link: string; label: string; accent: string }) {
  useEffect(() => {
    styleCal(loadCal(origin), accent)
  }, [origin, accent])

  return (
    <button type="button" className="btn btn--ghost" data-cal-link={link} data-cal-config='{"layout":"month_view","theme":"dark"}'>
      {label}
    </button>
  )
}

/** Agenda / formulaire Cal affiché directement dans la page. */
export function CalInline({ origin, link, accent }: { origin: string; link: string; accent: string }) {
  const id = `cal-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  useEffect(() => {
    const cal = loadCal(origin)
    styleCal(cal, accent)
    cal('inline', {
      elementOrSelector: `#${id}`,
      calLink: link,
      config: { layout: 'month_view', theme: 'dark' },
    })
  }, [origin, link, accent, id])

  return (
    <div className="cal-inline">
      <div id={id} className="cal-inline__frame" />
      <noscript>
        <a className="btn btn--primary" href={`${origin}/${link}`}>
          Ouvrir le formulaire de réservation
        </a>
      </noscript>
    </div>
  )
}
