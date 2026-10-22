import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Image', plural: 'Images' },
  admin: {
    group: 'Contenu',
    description:
      'Toutes les images du site. Envoyez vos photos en haute qualité : le site génère automatiquement des versions légères pour chaque écran.',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      label: 'Description de la photo',
      type: 'text',
      required: true,
      admin: {
        description:
          'Une phrase courte qui décrit la photo (ex. « Bébé endormi dans un panier en osier »). Utile pour Google et pour les personnes malvoyantes.',
      },
    },
  ],
  upload: {
    mimeTypes: ['image/*'],
    focalPoint: true,
    // Versions générées à l'envoi, en WebP pour alléger les pages.
    imageSizes: [
      { name: 'thumbnail', width: 480, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'card', width: 960, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'large', width: 1920, formatOptions: { format: 'webp', options: { quality: 82 } } },
      {
        name: 'og',
        width: 1200,
        height: 630,
        position: 'centre',
        formatOptions: { format: 'jpeg', options: { quality: 80 } },
      },
    ],
    adminThumbnail: 'thumbnail',
  },
}
