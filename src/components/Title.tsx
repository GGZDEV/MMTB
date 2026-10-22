import type { ElementType } from 'react'

/** Titre serif avec une seconde partie en italique couleur d'accent, comme sur la maquette. */
export function Title({
  as: Tag = 'h2',
  title,
  em,
  className = 'h2',
  id,
}: {
  as?: ElementType
  title?: string | null
  em?: string | null
  className?: string
  id?: string
}) {
  return (
    <Tag className={className} id={id}>
      {title}
      {title && em ? ' ' : null}
      {em ? <em>{em}</em> : null}
    </Tag>
  )
}
