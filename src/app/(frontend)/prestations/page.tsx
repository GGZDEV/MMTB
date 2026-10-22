import type { Metadata } from 'next'

import { PrestationCard } from '@/components/Cards'
import { BookCta, PageHero } from '@/components/PageHero'
import { getHome, getPrestations } from '@/lib/data'
import { buildMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Prestations',
    description: 'Séances photo grossesse, naissance, bébé, enfant, bain de lait et smash the cake : déroulé, durée et tarifs.',
    path: '/prestations',
  })
}

export default async function PrestationsPage() {
  const [home, prestations] = await Promise.all([getHome(), getPrestations()])
  return (
    <>
      <PageHero crumbs={[{ href: '/prestations', label: 'Prestations' }]} title="Les" em="prestations" lead={home.prestations?.text} />
      <section className="band">
        <div className="wrap section">
          <div className="grid-cards">
            {prestations.map((p, i) => (
              <PrestationCard key={p.id} prestation={p} index={i} />
            ))}
          </div>
        </div>
      </section>
      <BookCta />
    </>
  )
}
