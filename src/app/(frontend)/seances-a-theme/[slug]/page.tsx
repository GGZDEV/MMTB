import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Gallery } from '@/components/Gallery'
import { BookCta, PageHero } from '@/components/PageHero'
import { Photo } from '@/components/Photo'
import { RichText } from '@/components/RichText'
import { getClient, getTheme } from '@/lib/data'
import { toGalleryItems } from '@/lib/gallery'
import { buildMetadata } from '@/lib/seo'
import { themeTone } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTheme((await params).slug)
  if (!t) return {}
  return buildMetadata({
    title: `Mini-séance ${t.title}`,
    description: t.promoText || t.excerpt,
    path: `/seances-a-theme/${t.slug}`,
    meta: t.meta,
    image: t.image,
  })
}

export default async function ThemePage({ params }: Props) {
  const t = await getTheme((await params).slug)
  if (!t) notFound()
  const tone = themeTone(t.title)

  const photos = await (await getClient()).find({
    collection: 'photos',
    where: { theme: { equals: t.id } },
    sort: '_order',
    limit: 9,
    depth: 1,
  })
  const items = toGalleryItems(photos.docs)

  const facts = [
    { k: 'Période', v: t.period },
    { k: 'Dates', v: t.datesLabel },
    { k: 'Tarif', v: t.priceLabel },
  ].filter((f) => f.v)

  return (
    <>
      <PageHero
        crumbs={[
          { href: '/seances-a-theme', label: 'Séances à thème' },
          { href: `/seances-a-theme/${t.slug}`, label: t.title },
        ]}
        eyebrow="Séance à thème"
        title={t.headline || t.title}
        em={t.headlineEm}
        lead={t.promoText || t.excerpt}
      />
      <section className="wrap" style={{ paddingBottom: 'var(--sec-y)' }}>
        <div className="detail">
          <Photo media={t.image} placeholder={`[PHOTO — ${t.title}]`} tone={tone.tone} labelColor={tone.label} align="center" sizes="(max-width: 900px) 100vw, 50vw" priority />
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
            {!!t.details?.length && (
              <ul className="ticks">
                {t.details.map((d) => (
                  <li key={d.id}>{d.item}</li>
                ))}
              </ul>
            )}
            <RichText data={t.body} />
            <div className="btn-row">
              <Link href={t.calEvent ? `/?seance=${t.slug}#contact` : '/#contact'} className="btn btn--primary">
                Réserver un créneau
              </Link>
              <Link href="/seances-a-theme" className="btn btn--ghost">
                Toutes les séances à thème
              </Link>
            </div>
          </div>
        </div>
      </section>
      {items.length > 0 && (
        <section className="band">
          <div className="wrap section">
            <Gallery items={items} categories={[]} heading="Les éditions précédentes" />
          </div>
        </section>
      )}
      <BookCta />
    </>
  )
}
