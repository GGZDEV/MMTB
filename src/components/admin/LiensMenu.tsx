'use client'

import { useAuth } from '@payloadcms/ui'
import Link from 'next/link'
import { useState } from 'react'

/** En bas du menu : « Voir le site » et la bascule mode simple / mode avancé. */
export function LiensMenu() {
  const { user } = useAuth<{ id: number | string; modeAvance?: boolean | null }>()
  const [occupe, setOccupe] = useState(false)
  const avance = Boolean(user?.modeAvance)

  const basculer = async () => {
    if (!user) return
    setOccupe(true)
    const res = await fetch(`/api/users/${user.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modeAvance: !avance }),
    })
    if (res.ok) window.location.reload()
    else setOccupe(false)
  }

  return (
    <div className="mmtb-liens-menu">
      {/* Mode simple : l'onglet technique « API » des fiches est masqué. */}
      {user && !avance && <style>{'.doc-tab[href$="/api"]{display:none !important}'}</style>}
      <a href="/" target="_blank" rel="noopener noreferrer" className="mmtb-liens-menu__site">
        Voir le site ↗
      </a>
      <Link href="/admin" className="mmtb-liens-menu__aide">
        Accueil et aide
      </Link>
      {user && (
        <button type="button" onClick={basculer} disabled={occupe} className="mmtb-liens-menu__mode">
          {avance ? 'Revenir au mode simple' : 'Mode avancé (technique)'}
        </button>
      )}
    </div>
  )
}
