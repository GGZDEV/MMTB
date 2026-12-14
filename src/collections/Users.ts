import type { CollectionConfig } from 'payload'

import { cacheSiSimple } from '@/lib/modeAvance'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Compte', plural: 'Comptes' },
  admin: {
    group: 'Réglages',
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'modeAvance'],
    hidden: cacheSiSimple,
    description: 'Les personnes qui peuvent se connecter au back-office.',
  },
  auth: true,
  fields: [
    { name: 'name', label: 'Prénom', type: 'text' },
    {
      name: 'modeAvance',
      label: 'Mode avancé',
      type: 'checkbox',
      defaultValue: false,
      // Lu par le back-office pour afficher ou non les réglages techniques.
      saveToJWT: true,
      admin: {
        description:
          'Affiche les réglages techniques (adresse des pages, référencement Google, Cal, statistiques, comptes…). À laisser décoché pour un usage au quotidien. Se change aussi avec le lien en bas du menu.',
      },
    },
  ],
}
