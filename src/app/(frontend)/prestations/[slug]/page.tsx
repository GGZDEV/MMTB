import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Gallery } from '@/components/Gallery'
import { BookCta, PageHero } from '@/components/PageHero'
import { Photo } from '@/components/Photo'
import { RichText } from '@/components/RichText'
import { getClient, getPrestation } from '@/lib/data'
import { toGalleryItems } from '@/lib/gallery'
import { buildMetadata } from '@/lib/seo'
import { SITE_URL } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPrestation((await params).slug)
  if (!p) return {}
  return buildMetadata({
    title: `Séance photo ${p.title.toLowerCase()}`,
    description: p.intro || p.excerpt,
    path: `/prestations/${p.slug}`,
    meta: p.meta,
    image: p.image,
  })
}

export default async function PrestationPage({ params }: Props) {
  const p = await getPrestation((await params).slug)
  if (!p) notFound()

  const photos = await (await getClient()).find({
    collection: 'photos',
    where: { prestation: { equals: p.id } },
    sort: '_order',
    limit: 9,
    depth: 1,
  })
  const items = toGalleryItems(photos.docs)

  const facts = [
    { k: 'Durée', v: p.duration },
    { k: 'Photos', v: p.photosCount },
    { k: 'Lieu', v: p.location },
    { k: 'À partir de', v: p.priceLabel },
  ].filter((f) => f.v)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Séance photo ${p.title}`,
    description: p.excerpt,
    provider: { '@id': `${SITE_URL}/#studio` },
    url: `${SITE_URL}/prestations/${p.slug}`,
  }

  return (
    <>
      <PageHero
        crumbs={[
          { href: '/prestations', label: 'Prestations' },
          { href: `/prestations/${p.slug}`, label: p.title },
        ]}
        eyebrow="Prestation"
        title={p.title}
        lead={p.intro || p.excerpt}
      />
      <section className="wrap" style={{ paddingBottom: 'var(--sec-y)' }}>
        <div className="detail">
          <Photo media={p.image} placeholder={`[PHOTO — ${p.title.toLowerCase()}]`} tone="#3A2A21" align="center" sizes="(max-width: 900px) 100vw, 50vw" priority />
          <div className="stack" style={{ gap: 32 }}>
            {facts.length > 0 && (
              <dl className="facts">
                {facts.map((f) => (
                  <div key={f.k}>
                    <dt>{f.k}</dt>
                    <dd>{f.v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {!!p.included?.length && (
              <div className="stack" style={{ gap: 12 }}>
                <h2 className="h3">Ce qui est inclus</h2>
                <ul className="ticks">
                  {p.included.map((i) => (
                    <li key={i.id}>{i.item}</li>
                  ))}
                </ul>
              </div>
            )}
            <RichText data={p.body} />
            <div className="btn-row">
              <Link href={p.calEvent ? `/?seance=${p.slug}#contact` : '/#contact'} className="btn btn--primary">
                Réserver cette séance
              </Link>
              <Link href="/prestations" className="btn btn--ghost">
                Toutes les prestations
              </Link>
            </div>
          </div>
        </div>
      </section>
      {items.length > 0 && (
        <section className="band">
          <div className="wrap section">
            <Gallery items={items} categories={[]} heading="Quelques images" />
          </div>
        </section>
      )}
      <BookCta />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  )
}
