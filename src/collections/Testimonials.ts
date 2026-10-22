import type { CollectionConfig } from 'payload'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: 'Avis client', plural: 'Avis clients' },
  orderable: true,
  admin: {
    group: 'Contenu',
    useAsTitle: 'author',
    defaultColumns: ['author', 'session', 'published'],
  },
  access: { read: () => true },
  fields: [
    { name: 'quote', label: 'Avis', type: 'textarea', required: true },
    {
      type: 'row',
      fields: [
        { name: 'author', label: 'Prénom / famille', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'session', label: 'Séance', type: 'text', admin: { width: '50%', description: 'Ex. : Séance naissance' } },
      ],
    },
    { name: 'published', label: 'Afficher sur le site', type: 'checkbox', defaultValue: true },
  ],
}
