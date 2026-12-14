'use client'

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useState } from 'react'

/** Icônes du menu (traits simples, 24 × 24). */
const ICONES: Record<string, ReactNode> = {
  accueil: <path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />,
  galeries: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  photos: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 16l5-5 4 4 3-3 6 6" />
    </>
  ),
  themes: (
    <>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M3 9h18M8 2v4M16 2v4" />
    </>
  ),
  prestations: (
    <>
      <path d="M20 12l-8 8-9-9V3h8z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  home: <path d="M3 9l9-6 9 6v12H3z" />,
  avis: <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />,
  faq: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01" />
    </>
  ),
  coordonnees: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  demandes: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  images: (
    <>
      <rect x="6" y="6" width="15" height="15" rx="2" />
      <path d="M3 17V5a2 2 0 0 1 2-2h12" />
    </>
  ),
  pages: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 13h7M9 17h7" />
    </>
  ),
  comptes: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.3 3.8 5" />
    </>
  ),
  site: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
}

const Icone = ({ nom }: { nom: string }) => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {ICONES[nom]}
  </svg>
)

type Lien = { href: string; label: string; icone: string; pastille?: number; exact?: boolean }

type Props = {
  avance: boolean
  userId: number | string
  galeriesAValider: number
  demandes: number
  nouvellesDemandes: number
}

export function MenuLiens({ avance, userId, galeriesAValider, demandes, nouvellesDemandes }: Props) {
  const pathname = usePathname() ?? ''
  const [occupe, setOccupe] = useState(false)

  const liens: Lien[] = [
    { href: '/admin', label: 'Tableau de bord', icone: 'accueil', exact: true },
    { href: '/admin/collections/seances-clients', label: 'Galeries clients', icone: 'galeries', pastille: galeriesAValider },
    // Les demandes du formulaire du site : seulement s'il y en a (avec Cal, elles arrivent dans Cal).
    ...(demandes > 0 || avance
      ? [{ href: '/admin/collections/requests', label: 'Demandes de contact', icone: 'demandes', pastille: nouvellesDemandes }]
      : []),
    { href: '/?edition', label: 'Photos de l’accueil', icone: 'home' },
    { href: '/admin/collections/photos', label: 'Photos du site', icone: 'photos' },
    { href: '/admin/collections/themes', label: 'Séances à thème', icone: 'themes' },
    { href: '/admin/collections/prestations', label: 'Prestations & tarifs', icone: 'prestations' },
    { href: '/admin/globals/home', label: 'Page d’accueil', icone: 'home' },
    { href: '/admin/collections/testimonials', label: 'Avis clients', icone: 'avis' },
    { href: '/admin/globals/faq', label: 'Questions fréquentes', icone: 'faq' },
    { href: '/admin/globals/settings', label: 'Mes coordonnées', icone: 'coordonnees' },
  ]
  const liensAvances: Lien[] = [
    { href: '/admin/collections/media', label: 'Bibliothèque d’images', icone: 'images' },
    { href: '/admin/collections/pages', label: 'Pages légales', icone: 'pages' },
    { href: '/admin/collections/users', label: 'Comptes', icone: 'comptes' },
  ]

  const actif = (l: Lien) => (l.exact ? pathname === l.href || pathname === `${l.href}/` : pathname.startsWith(l.href))

  const rendre = (l: Lien) => (
    <Link
      key={l.href}
      href={l.href}
      prefetch={false}
      aria-current={actif(l) ? 'page' : undefined}
      className={actif(l) ? 'mmtb-menu__lien mmtb-menu__lien--actif' : 'mmtb-menu__lien'}
    >
      <Icone nom={l.icone} />
      <span className="mmtb-menu__texte">{l.label}</span>
      {l.pastille ? (
        <span className="mmtb-menu__pastille" aria-label={`${l.pastille} à traiter`}>
          {l.pastille}
        </span>
      ) : null}
    </Link>
  )

  const basculer = async () => {
    setOccupe(true)
    const res = await fetch(`/api/users/${userId}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modeAvance: !avance }),
    })
    if (res.ok) window.location.reload()
    else setOccupe(false)
  }

  return (
    <div className="mmtb-menu">
      {/* La liste d'origine de Payload est masquée : ce menu la remplace. */}
      <style>{'.nav__wrap > .nav-group, .nav__wrap > .nav__link{display:none !important}'}</style>
      {/* Mode simple : l'onglet technique « API » des fiches est masqué. */}
      {!avance && <style>{'.doc-tab[href$="/api"]{display:none !important}'}</style>}

      <Link href="/admin" prefetch={false} className="mmtb-menu__marque">
        <img src="/logo.png" alt="" width={34} height={34} />
        <span>Montre moi ta bouille</span>
      </Link>

      <nav aria-label="Menu du back-office" className="mmtb-menu__liens">
        {liens.map(rendre)}
        {avance && (
          <>
            <div className="mmtb-menu__titre">Avancé</div>
            {liensAvances.map(rendre)}
          </>
        )}
      </nav>

      <div className="mmtb-menu__separateur" />
      <a href="/" target="_blank" rel="noopener noreferrer" className="mmtb-menu__lien mmtb-menu__lien--site">
        <Icone nom="site" />
        <span className="mmtb-menu__texte">Voir le site</span>
      </a>
      <button type="button" onClick={basculer} disabled={occupe} className="mmtb-menu__mode">
        {avance ? 'Revenir au mode simple' : 'Mode avancé (technique)'}
      </button>
    </div>
  )
}
