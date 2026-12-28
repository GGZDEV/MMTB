import type { ElementType } from 'react'

/** Empêche une coupure de ligne au trait d'union (« Gardez-en », « mini-séances »). */
const insecable = (texte?: string | null) =>
  texte?.split(/(\S+-\S+)/).map((mot, i) =>
    i % 2 ? (
      <span key={i} style={{ whiteSpace: 'nowrap' }}>
        {mot}
      </span>
    ) : (
      mot
    ),
  )

/** Titre en deux parties. `accent` colore la seconde : réservé au grand titre de l'accueil, pour qu'il reste le seul. */
export function Title({
  as: Tag = 'h2',
  title,
  em,
  className = 'h2',
  id,
  accent = false,
}: {
  as?: ElementType
  title?: string | null
  em?: string | null
  className?: string
  id?: string
  accent?: boolean
}) {
  return (
    <Tag className={className} id={id}>
      {insecable(title)}
      {title && em ? ' ' : null}
      {em && accent ? <em className="title-accent">{insecable(em)}</em> : insecable(em)}
    </Tag>
  )
}
