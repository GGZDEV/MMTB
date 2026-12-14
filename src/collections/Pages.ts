import type { CollectionConfig } from 'payload'

import { slugField } from '@/fields/slug'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page légale', plural: 'Pages légales' },
  admin: {
    group: 'Pages du site',
    useAsTitle: 'title',
    preview: (doc) => `/${doc.slug}`,
    defaultColumns: ['title', 'slug', 'inFooter'],
    description: 'Pages de texte simples : mentions légales, conditions générales de vente, confidentialité… Elles sont reliées en bas de chaque page du site.',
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
