'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Effets globaux du site :
 * - apparition douce des blocs marqués data-reveal au défilement ;
 * - pas de clic droit ni de glisser-déposer sur les photos (protection légère).
 */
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
