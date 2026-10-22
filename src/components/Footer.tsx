import Link from 'next/link'

import { getFooterPages, getSettings } from '@/lib/data'

export async function Footer() {
  const [settings, pages] = await Promise.all([getSettings(), getFooterPages()])
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Link href="/" className="logo">
          Montre moi <em>ta bouille !</em>
        </Link>
        <nav aria-label="Liens secondaires">
          {settings.instagram && (
            <a href={settings.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          )}
          {settings.facebook && (
            <a href={settings.facebook} target="_blank" rel="noopener noreferrer">
              Facebook
            </a>
          )}
          <Link href="/faq">Questions fréquentes</Link>
          {pages.map((p) => (
            <Link key={p.id} href={`/${p.slug}`}>
              {p.title}
            </Link>
          ))}
        </nav>
        <span>
          © {new Date().getFullYear()} Montre moi ta bouille !{settings.city ? ` — ${settings.city}` : ''}
        </span>
      </div>
    </footer>
  )
}
