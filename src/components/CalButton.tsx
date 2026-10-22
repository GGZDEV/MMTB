'use client'

import { useEffect } from 'react'

type CalFn = ((...args: unknown[]) => void) & { loaded?: boolean; ns?: Record<string, unknown>; q?: unknown[] }

declare global {
  interface Window {
    Cal?: CalFn
  }
}

/**
 * Bouton qui ouvre l'agenda Cal (Cal.com ou votre instance auto-hébergée) dans une fenêtre par-dessus le site.
 * Reprend le chargeur officiel de Cal, en version lisible.
 */
export function CalButton({ origin, link, label }: { origin: string; link: string; label: string }) {
  useEffect(() => {
    const embedUrl = `${origin}/embed/embed.js`
    if (!window.Cal) {
      const queue: unknown[] = []
      const cal = ((...args: unknown[]) => {
        queue.push(args)
      }) as CalFn
      cal.q = queue
      cal.ns = {}
      window.Cal = cal
      const s = document.createElement('script')
      s.src = embedUrl
      s.async = true
      document.head.appendChild(s)
    }
    window.Cal!('init', { origin })
    window.Cal!('ui', { theme: 'dark', hideEventTypeDetails: false, layout: 'month_view' })
  }, [origin])

  return (
    <button type="button" className="btn btn--ghost" data-cal-link={link} data-cal-config='{"layout":"month_view","theme":"dark"}'>
      {label}
    </button>
  )
}
