import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PageHero } from '@/components/PageHero'
import { RichText } from '@/components/RichText'
import { getPage } from '@/lib/data'
import { buildMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug)
  if (!page) return {}
  return buildMetadata({ title: page.title, path: `/${page.slug}`, meta: page.meta })
}

export default async function SimplePage({ params }: Props) {
  const page = await getPage((await params).slug)
  if (!page) notFound()
  return (
    <>
      <PageHero crumbs={[{ href: `/${page.slug}`, label: page.title }]} title={page.title} />
      <section className="wrap" style={{ paddingBottom: 'var(--sec-y)' }}>
        <RichText data={page.body} />
      </section>
    </>
  )
}
