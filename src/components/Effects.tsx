'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Effets globaux du site :
 * - apparition douce des blocs marqués data-reveal au défilement ;
 * - pas de clic droit ni de glisser-déposer sur les photos (protection légère) ;
 * - liens vers une ancre de la page (ex. « Réserver » → #contact) : on arrive pile sur le bloc,
 *   même si on a déjà cliqué avant, et on corrige la position si la page bouge pendant le
 *   défilement (agenda Cal qui se charge, photos…).
 */

/** Écart laissé sous l'en-tête collant quand on arrive sur une ancre. */
const ECART = 16

/** Élément à cadrer pour une ancre : son enfant marqué data-ancre-cible s'il existe (ex. la carte contact). */
function cibleAncre(hash: string): HTMLElement | null {
  const id = decodeURIComponent(hash.replace(/^#/, ''))
  if (!id) return null
  const el = document.getElementById(id)
  return el?.querySelector<HTMLElement>('[data-ancre-cible]') ?? el
}

/** Fait défiler jusqu'à l'ancre, puis réajuste pendant ~2 s si la mise en page change. */
function allerA(hash: string): () => void {
  const cible = cibleAncre(hash)
  if (!cible) return () => {}
  // Le bloc ne doit pas être décalé par l'animation d'apparition au moment de la mesure.
  delete cible.dataset.pending
  delete cible.closest<HTMLElement>('[data-reveal]')?.dataset.pending
  const position = () => {
    const enTete = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0
    return Math.max(0, Math.round(cible.getBoundingClientRect().top + window.scrollY - enTete - ECART))
  }
  let derniere = position()
  window.scrollTo({ top: derniere, behavior: 'smooth' })

  const corriger = () => {
    const p = position()
    if (Math.abs(p - derniere) > 2) {
      derniere = p
      window.scrollTo({ top: p, behavior: 'smooth' })
    }
  }
  // La page (agenda Cal, photos) ou l'en-tête (qui rapetisse en défilant) peuvent changer de taille.
  const ro = new ResizeObserver(corriger)
  ro.observe(document.body)
  const verif = setInterval(corriger, 150)
  const fin = () => {
    ro.disconnect()
    clearInterval(verif)
    clearTimeout(minuterie)
    window.removeEventListener('wheel', fin)
    window.removeEventListener('touchstart', fin)
    window.removeEventListener('keydown', fin)
  }
  const minuterie = setTimeout(fin, 2500)
  // Si la personne fait défiler elle-même, on la laisse faire.
  window.addEventListener('wheel', fin, { passive: true })
  window.addEventListener('touchstart', fin, { passive: true })
  window.addEventListener('keydown', fin)
  return fin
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
