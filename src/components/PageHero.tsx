import Link from 'next/link'

import { SITE_URL } from '@/lib/site'

import { Title } from './Title'

type Crumb = { href: string; label: string }

/** En-tête des pages intérieures, avec fil d'Ariane (visible et lisible par Google). */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  em,
  lead,
}: {
  crumbs: Crumb[]
  eyebrow?: string | null
  title: string
  em?: string | null
  lead?: string | null
}) {
  const all = [{ href: '/', label: 'Accueil' }, ...crumbs]
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: `${SITE_URL}${c.href}` })),
  }
  return (
    <div className="wrap">
      <div className="page-hero">
        <nav aria-label="Fil d’Ariane" className="crumbs">
          {all.map((c, i) => (
            <span key={c.href}>
              {i < all.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              {i < all.length - 1 && <span aria-hidden="true"> / </span>}
            </span>
          ))}
        </nav>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <Title as="h1" className="h1" title={title} em={em} />
        {lead && <p className="lead">{lead}</p>}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  )
}

/** Bandeau d'appel à réserver en bas des pages intérieures. */
export function BookCta({ text = 'Une question, une date en tête ? Écrivez-moi, je vous réponds rapidement.' }: { text?: string }) {
  return (
    <section className="section" style={{ paddingLeft: 'var(--pad-x)', paddingRight: 'var(--pad-x)' }}>
      <div className="contact-card" style={{ gridTemplateColumns: '1fr', textAlign: 'center', justifyItems: 'center', gap: 24 }}>
        <Title title="Réservons" em="votre séance" />
        <p className="lead" style={{ maxWidth: '36rem' }}>
          {text}
        </p>
        <Link href="/#contact" className="btn btn--primary">
          Faire une demande
        </Link>
      </div>
    </section>
  )
}
