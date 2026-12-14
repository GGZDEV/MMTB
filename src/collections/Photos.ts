import type { CollectionConfig } from 'payload'

export const Photos: CollectionConfig = {
  slug: 'photos',
  labels: { singular: 'Photo', plural: 'Photos du site' },
  orderable: true,
  admin: {
    group: 'Mon site',
    useAsTitle: 'caption',
    preview: () => '/galerie',
    defaultColumns: ['caption', 'image', 'prestation', 'theme', 'featured'],
    description:
      'Les photos de la page « Galerie » du site. Pour en ajouter une : bouton « Ajouter » en haut à droite. Pour changer l’ordre : attrapez une ligne par la poignée ⋮⋮ et glissez-la. Cochez « Sur l’accueil » pour les 6 photos de la page d’accueil.',
  },
  access: { read: () => true },
  fields: [
    { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media', required: true },
    {
      name: 'caption',
      label: 'Légende',
      type: 'text',
      admin: { description: 'Facultatif. Sert aussi de nom dans cette liste. Ex. : Léa, 10 jours' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'prestation',
          label: 'Rangée dans (prestation)',
          type: 'relationship',
          relationTo: 'prestations',
          admin: { width: '50%' },
        },
        {
          name: 'theme',
          label: 'Ou séance à thème',
          type: 'relationship',
          relationTo: 'themes',
          admin: { width: '50%', description: 'À la place d’une prestation. Classée dans le filtre « Saisonnier ».' },
        },
      ],
    },
    {
      name: 'featured',
      label: 'Sur l’accueil',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'L’accueil montre 6 photos : cochez-en 6 en tout.' },
    },
    {
      name: 'tall',
      label: 'Format haut sur l’accueil',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Pour une photo en portrait : elle prend deux rangées dans la mosaïque.',
        condition: (data) => Boolean(data?.featured),
      },
    },
  ],
}
