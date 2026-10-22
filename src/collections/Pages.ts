import type { CollectionConfig } from 'payload'

import { slugField } from '@/fields/slug'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page simple', plural: 'Pages simples' },
  admin: {
    group: 'Contenu',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'inFooter'],
    description: 'Pages de texte : mentions légales, CGV, confidentialité…',
  },
  access: { read: () => true },
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true },
    { name: 'body', label: 'Contenu', type: 'richText', required: true },
    {
      name: 'inFooter',
      label: 'Lien dans le pied de page',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    slugField(),
  ],
}
