import type { Metadata } from 'next'

import { Gallery } from '@/components/Gallery'
import { BookCta, PageHero } from '@/components/PageHero'
import { getPhotos, getPrestations } from '@/lib/data'
import { DEMO_GALLERY, galleryCategories, toGalleryItems } from '@/lib/gallery'
import { buildMetadata } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Galerie',
    description: 'Photos de grossesse, naissance, bébé, enfant, bain de lait et smash the cake réalisées au studio et en extérieur.',
    path: '/galerie',
  })
}

export default async function GaleriePage() {
  const [photos, prestations] = await Promise.all([getPhotos(), getPrestations()])
  const items = photos.length ? toGalleryItems(photos) : DEMO_GALLERY
  const categories = photos.length ? galleryCategories(items, prestations) : []
  return (
    <>
      <PageHero
        crumbs={[{ href: '/galerie', label: 'Galerie' }]}
        title="La"
        em="galerie"
        lead="Un aperçu des séances : ventres ronds, nouveau-nés, premières bougies et grandes bouilles. Cliquez sur une photo pour l’agrandir."
      />
      <section className="band">
        <div className="wrap section">
          <Gallery items={items} categories={categories} heading="Photos" headingHidden />
        </div>
      </section>
      <BookCta />
    </>
  )
}
