'use client'

import { useState } from 'react'

/** Bouton « Copier le lien » d'une galerie client (tableau de bord). */
export function CopierLien({ lien }: { lien: string }) {
  const [copie, setCopie] = useState(false)
  return (
    <button
      type="button"
      className="mmtb-lien-action"
      onClick={async () => {
        await navigator.clipboard.writeText(lien)
        setCopie(true)
        setTimeout(() => setCopie(false), 2000)
      }}
    >
      {copie ? 'Lien copié ✓' : 'Copier le lien'}
    </button>
  )
}
