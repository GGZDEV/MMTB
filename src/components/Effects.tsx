'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { cibleAncre, defilerVers } from '@/lib/defiler'

/**
 * Effets globaux du site :
 * - apparition douce des blocs marqués data-reveal au défilement ;
 * - pas de clic droit ni de glisser-déposer sur les photos (protection légère) ;
 * - liens vers une ancre de la page (ex. « Réserver » → #contact) : on arrive pile sur le bloc,
 *   même si on a déjà cliqué avant, et on corrige la position si la page bouge pendant le
 *   défilement (agenda Cal qui se charge, photos…).
 */

/** Fait défiler jusqu'à une ancre (#contact…). */
const allerA = (hash: string) => {
  const cible = cibleAncre(hash)
  return cible ? defilerVers(cible) : () => {}
}

export function Effects() {
  const pathname = usePathname()

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    // On ne masque que ce qui est sous la ligne de flottaison : rien ne clignote en haut de page.
    const els = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    )
    els.forEach((el) => (el.dataset.pending = 'true'))
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            delete (e.target as HTMLElement).dataset.pending
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )
    els.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      els.forEach((el) => delete el.dataset.pending)
    }
  }, [pathname])

  // Liens vers une ancre de la page actuelle
  useEffect(() => {
    let arreter = () => {}
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement | null)?.closest?.('a')
      if (!a || !a.hash || (a.target && a.target !== '_self')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return
      if (!cibleAncre(url.hash)) return
      e.preventDefault()
      if (location.hash !== url.hash) history.replaceState(history.state, '', url.hash)
      arreter()
      arreter = allerA(url.hash)
    }
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      arreter()
    }
  }, [])

  // Arrivée sur une page avec une ancre (ex. « Réserver » depuis une autre page)
  useEffect(() => {
    if (!location.hash || !cibleAncre(location.hash)) return
    const t = setTimeout(() => (arreter = allerA(location.hash)), 50)
    let arreter = () => {}
    return () => {
      clearTimeout(t)
      arreter()
    }
  }, [pathname])

  useEffect(() => {
    const block = (e: Event) => {
      if ((e.target as HTMLElement | null)?.tagName === 'IMG') e.preventDefault()
    }
    document.addEventListener('contextmenu', block)
    document.addEventListener('dragstart', block)
    return () => {
      document.removeEventListener('contextmenu', block)
      document.removeEventListener('dragstart', block)
    }
  }, [])

  return null
}
