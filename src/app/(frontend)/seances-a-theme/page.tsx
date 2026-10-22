import type { Metadata } from 'next'

import { ThemeCard } from '@/components/Cards'
import { BookCta, PageHero } from '@/components/PageHero'
import { getHome, getThemes } from '@/lib/data'
import { buildMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Séances à thème',
    description: 'Mini-séances photo saisonnières (Noël, sortie en forêt…) avec un décor créé pour l’occasion. Places limitées.',
    path: '/seances-a-theme',
  })
}

export default async function ThemesPage() {
  const [home, themes] = await Promise.all([getHome(), getThemes()])
  return (
    <>
      <PageHero
        crumbs={[{ href: '/seances-a-theme', label: 'Séances à thème' }]}
        eyebrow={home.themes?.eyebrow}
        title={home.themes?.title || 'Séances'}
        em={home.themes?.titleEm || 'à thème'}
        lead={home.themes?.text}
      />
      <section className="wrap" style={{ paddingBottom: 'var(--sec-y)' }}>
        <div className="grid-cards">
          {themes.map((t, i) => (
            <ThemeCard key={t.id} theme={t} index={i} />
          ))}
        </div>
      </section>
      <BookCta text="Un thème, un lieu ou un univers qui vous ressemble ? On construit ensemble un shooting sur mesure." />
    </>
  )
}
