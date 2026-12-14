import type { Payload } from 'payload'

import { estAvance } from '@/lib/modeAvance'

import { MenuLiens } from './MenuLiens'

type Props = { payload: Payload; user?: { id: number | string; modeAvance?: boolean | null } | null }

/** Menu de gauche du back-office (remplace la liste de Payload) : logo, liens avec icônes, pastilles. */
export async function Menu({ payload, user }: Props) {
  if (!user) return null
  const [aValider, demandes, nouvellesDemandes] = await Promise.all([
    payload.count({ collection: 'seances-clients', where: { statut: { equals: 'validee' } } }),
    payload.count({ collection: 'requests' }),
    payload.count({ collection: 'requests', where: { status: { equals: 'new' } } }),
  ])
  return (
    <MenuLiens
      avance={estAvance(user)}
      userId={user.id}
      galeriesAValider={aValider.totalDocs}
      demandes={demandes.totalDocs}
      nouvellesDemandes={nouvellesDemandes.totalDocs}
    />
  )
}
