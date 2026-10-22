import type { CollectionConfig } from 'payload'

export const Photos: CollectionConfig = {
  slug: 'photos',
  labels: { singular: 'Photo de galerie', plural: 'Galerie' },
  orderable: true,
  admin: {
    group: 'Contenu',
    useAsTitle: 'caption',
    defaultColumns: ['caption', 'image', 'prestation', 'theme', 'featured'],
    description:
      'Les photos de la galerie. Glissez-déposez pour choisir l’ordre. Cochez « Sur l’accueil » pour les 6 photos de la page d’accueil.',
  },
  access: { read: () => true },
  fields: [
    { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'caption',
      label: 'Légende',
      type: 'text',
      admin: { description: 'Facultatif. Sert aussi de nom dans cette liste.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'prestation',
          label: 'Catégorie (prestation)',
          type: 'relationship',
          relationTo: 'prestations',
          admin: { width: '50%' },
        },
        {
          name: 'theme',
          label: 'Ou séance à thème',
          type: 'relationship',
          relationTo: 'themes',
          admin: { width: '50%', description: 'Classée dans le filtre « Saisonnier ».' },
        },
      ],
    },
    {
      name: 'featured',
      label: 'Sur l’accueil',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'tall',
      label: 'Format haut sur l’accueil',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Pour une photo en portrait : elle prend deux rangées dans la mosaïque.' },
    },
  ],
}
