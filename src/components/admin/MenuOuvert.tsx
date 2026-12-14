'use client'

import { useNav, useWindowInfo } from '@payloadcms/ui'
import { useEffect } from 'react'

/**
 * Payload replie le menu sur les écrans de moins de 1440 px (la plupart des portables).
 * Ici on le laisse ouvert dès que l'écran est assez large (> 1024 px) : le menu reste
 * toujours visible, comme sur la maquette. Sur téléphone, il reste replié (bouton ☰).
 */
export function MenuOuvert() {
  const { setNavOpen } = useNav()
  const {
    breakpoints: { l: grand, m: moyen },
  } = useWindowInfo()

  useEffect(() => {
    if (moyen !== false) return
    // Après le repli automatique de Payload (qui s'exécute juste après cet effet).
    const t = setTimeout(() => setNavOpen(true), 0)
    return () => clearTimeout(t)
  }, [grand, moyen, setNavOpen])

  return null
}
