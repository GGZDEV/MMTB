import type { Field } from 'payload'

import { siAvance } from '@/lib/modeAvance'

/**
 * Événement Cal à proposer pour cette séance dans le bloc « Réservons votre séance ».
 * Les familles choisissent d'abord la séance, puis l'agenda de cet événement s'affiche.
 */
export const calEventField = (): Field => ({
  name: 'calEvent',
  label: 'Réservation en ligne (Cal)',
  type: 'text',
  admin: {
    position: 'sidebar',
    condition: siAvance,
    description:
      'Lien de l’événement Cal de cette séance, ex. : mmtb/seance-naissance (l’adresse complète copiée depuis Cal fonctionne aussi). Rempli = la séance est proposée dans « Réservons votre séance ». Vide = elle n’y apparaît pas.',
  },
})
