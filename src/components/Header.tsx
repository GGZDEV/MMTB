'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { LogoContent } from './Logo'

/** Les liens continuent la phrase du logo : « Montre moi ta bouille ! Tes prestations, tes séances à thème… » */
export const NAV = [
  { href: '/prestations', label: 'Tes prestations' },
  { href: '/seances-a-theme', label: 'tes séances à thème' },
  { href: '/galerie', label: 'ta galerie' },
  { href: '/#apropos', label: 'qui tu es' },
]

export function Header({ logo }: { logo: string }) {
  const pathname = usePathname()
  // Le menu mémorise la page sur laquelle il a été ouvert : il se referme donc tout seul
  // quand on change de page, sans effet supplémentaire.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === pathname
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const current = (href: string) => (href.startsWith('/#') ? false : pathname.startsWith(href))

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="site-header__inner">
        <Link href="/" className="logo" aria-label="Montre moi ta bouille ! (accueil)">
          <LogoContent src={logo} size={56} />
        </Link>
        <nav className="nav" aria-label="Navigation principale">
          {NAV.map((item, i) => (
            <span key={item.href}>
              <Link href={item.href} aria-current={current(item.href) ? 'page' : undefined}>
                {item.label}
              </Link>
              {i < NAV.length - 1 && (
                <span className="nav__virgule" aria-hidden="true">
                  ,
                </span>
              )}
            </span>
          ))}
          <span>
            <span className="nav__virgule">et </span>
            <Link href="/#contact" className="nav__reserver">
              réservons !
            </Link>
          </span>
        </nav>
        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setOpen(!open)}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
          </svg>
        </button>
      </div>
      <div id="menu-mobile" className="mobile-menu" data-open={open}>
        <ul>
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/#contact" className="btn btn--primary" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              Réserver une séance
            </Link>
          </li>
        </ul>
      </div>
    </header>
  )
}
