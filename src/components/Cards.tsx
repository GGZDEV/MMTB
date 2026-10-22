import Link from 'next/link'

import type { Prestation, Theme } from '@/payload-types'
import { themeTone, toneAt } from '@/lib/site'

import { Photo } from './Photo'

export function PrestationCard({ prestation: p, index }: { prestation: Prestation; index: number }) {
  return (
    <Link href={`/prestations/${p.slug}`} className="card">
      <Photo
        media={p.image}
        placeholder={`[PHOTO — ${p.title.toLowerCase()}]`}
        tone={toneAt(index)}
        labelColor="#C2AA96"
        sizes="(max-width: 760px) 100vw, 33vw"
      />
      <p className="card__num">{String(index + 1).padStart(2, '0')}</p>
      <h3 className="h3">{p.title}</h3>
      <p className="card__text">{p.excerpt}</p>
      <p className="card__foot">
        <span>À partir de {p.priceLabel || '[TARIF]'}</span>
        <span aria-hidden="true">Découvrir →</span>
      </p>
    </Link>
  )
}

export function ThemeCard({ theme: t, index }: { theme: Theme; index: number }) {
  const tone = themeTone(t.title, index)
  return (
    <Link href={`/seances-a-theme/${t.slug}`} className="theme-card">
      <Photo media={t.image} placeholder={`[PHOTO — ${t.title}]`} tone={tone.tone} labelColor={tone.label} sizes="(max-width: 760px) 100vw, 33vw" />
      <div className="theme-card__body">
        <h3 className="h3">{t.title}</h3>
        <p>{t.excerpt}</p>
        {t.period && <p className="theme-card__period">{t.period}</p>}
      </div>
    </Link>
  )
}
