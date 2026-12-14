import Image from 'next/image'

import type { Media } from '@/payload-types'
import { mediaSrc } from '@/lib/site'

type Props = {
  media?: Media | number | null
  /** Texte affiché dans le cadre tant qu'aucune photo n'est choisie. */
  placeholder: string
  tone?: string
  labelColor?: string
  className?: string
  sizes?: string
  priority?: boolean
  align?: 'start' | 'center'
}

/**
 * Cadre photo : affiche l'image choisie dans le back-office,
 * ou un cadre teinté avec une étiquette tant qu'il n'y en a pas.
 */
export function Photo({
  media,
  placeholder,
  tone = '#3A2A21',
  labelColor,
  className = '',
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
  align = 'start',
}: Props) {
  const img = typeof media === 'object' && media?.url ? media : null
  return (
    <div className={`photo ${align === 'center' ? 'photo--center' : ''} ${className}`} style={{ background: tone }}>
      {img ? (
        <Image
          src={mediaSrc(img, 'large')!}
          alt={img.alt}
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          style={{ objectFit: 'cover', objectPosition: `${img.focalX ?? 50}% ${img.focalY ?? 50}%` }}
        />
      ) : (
        <span className="photo__label" style={labelColor ? { color: labelColor } : undefined}>
          {placeholder}
        </span>
      )}
    </div>
  )
}
