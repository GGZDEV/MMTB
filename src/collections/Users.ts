import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Compte', plural: 'Comptes' },
  admin: {
    group: 'Réglages',
    useAsTitle: 'email',
  },
  auth: true,
  fields: [{ name: 'name', label: 'Prénom', type: 'text' }],
}
