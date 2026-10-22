import type { Metadata } from 'next'

import { BookCta, PageHero } from '@/components/PageHero'
import { getFaq } from '@/lib/data'
import { buildMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Questions fréquentes',
    description: 'Quand réserver une séance naissance, que prévoir comme tenues, combien de temps dure une séance… Toutes les réponses.',
    path: '/faq',
  })
}

export default async function FaqPage() {
  const faq = await getFaq()
  const items = faq.items ?? []
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  }
  return (
    <>
      <PageHero crumbs={[{ href: '/faq', label: 'Questions fréquentes' }]} title="Questions" em="fréquentes" lead={faq.intro} />
      <section className="wrap" style={{ paddingBottom: 'var(--sec-y)' }}>
        <div className="faq">
          {items.map((i) => (
            <details key={i.id}>
              <summary>{i.question}</summary>
              <p>{i.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <BookCta />
      {items.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </>
  )
}
