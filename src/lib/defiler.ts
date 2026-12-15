/** Défilement précis vers un bloc de la page, sous l'en-tête collant. */

/** Écart laissé sous l'en-tête collant quand on arrive sur une ancre. */
const ECART = 16

/**
 * Élément à cadrer pour une ancre : son enfant marqué data-ancre-cible s'il existe (ex. la carte
 * contact), ou en priorité data-ancre-cible="prioritaire" (ex. séance déjà choisie + agenda).
 */
export function cibleAncre(hash: string): HTMLElement | null {
  const id = decodeURIComponent(hash.replace(/^#/, ''))
  if (!id) return null
  const el = document.getElementById(id)
  return (
    el?.querySelector<HTMLElement>('[data-ancre-cible="prioritaire"]') ??
    el?.querySelector<HTMLElement>('[data-ancre-cible]') ??
    el
  )
}

/**
 * Fait défiler pour placer `cible` juste sous l'en-tête collant, puis réajuste pendant ~2 s si
 * la mise en page change (agenda Cal qui se charge, photos, en-tête qui rapetisse).
 * Renvoie une fonction pour arrêter les réajustements.
 */
export function defilerVers(cible: HTMLElement): () => void {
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
