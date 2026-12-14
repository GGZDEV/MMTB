import Image from 'next/image'

import type { Media } from '@/payload-types'
import { type Cadrage, styleImage } from '@/lib/cadrage'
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
  /** Cadrage choisi dans le mode édition (position + zoom). */
  cadrage?: Cadrage | null
  /** Emplacement modifiable en mode édition (ex. « hero-0 »). Absent hors mode édition. */
  slot?: string
  /** Forme du cadre (largeur ÷ hauteur), pour charger une photo assez grande quand elle est rognée. */
  ratio?: number
}

/**
 * Le navigateur choisit la taille de la photo d'après « sizes » (largeur du cadre).
 * Mais une photo rognée pour remplir le cadre (paysage dans un cadre en hauteur) ou zoomée
 * est affichée plus large que le cadre : on agrandit « sizes » d'autant, sinon elle est floue.
 */
export function agrandirSizes(sizes: string, facteur: number): string {
  if (!(facteur > 1.05)) return sizes
  return sizes.replace(/(\d+(?:\.\d+)?)(vw|px)(?=\s*(?:,|$))/g, (_, n: string, unite: string) => `${Math.ceil(Number(n) * facteur)}${unite}`)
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
  cadrage,
  slot,
  ratio = 1,
}: Props) {
  const img = typeof media === 'object' && media?.url ? media : null
  const ratioPhoto = img?.width && img?.height ? img.width / img.height : 1
  const facteur = (cadrage?.zoom ?? 1) * Math.max(1, ratioPhoto / ratio)
  return (
    <div className={`photo ${align === 'center' ? 'photo--center' : ''} ${className}`} style={{ background: tone }}
      data-slot={slot}
      data-media={slot && img ? img.id : undefined}
    >
      {img ? (
        <Image
          src={mediaSrc(img, 'large')!}
          alt={img.alt}
          fill
          sizes={agrandirSizes(sizes, facteur)}
          quality={90}
          priority={priority}
          draggable={false}
          style={styleImage(cadrage, img.focalX, img.focalY)}
        />
      ) : (
        <span className="photo__label" style={labelColor ? { color: labelColor } : undefined}>
          {placeholder}
        </span>
      )}
    </div>
  )
}
