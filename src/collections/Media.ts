import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Image', plural: 'Bibliothèque d’images' },
  admin: {
    group: 'Mon site',
    description:
      'Toutes les images déjà envoyées sur le site. Vous n’avez en général pas besoin de venir ici : on ajoute une photo directement depuis la fiche qui l’utilise (prestation, galerie…). Envoyez vos photos en haute qualité : le site crée tout seul des versions légères.',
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
    // Versions générées à l'envoi, en WebP. Ce sont les « sources » que le site redimensionne ensuite :
    // elles doivent rester très fidèles (qualité 92), sinon la photo est compressée deux fois et perd en netteté.
    imageSizes: [
      { name: 'thumbnail', width: 480, formatOptions: { format: 'webp', options: { quality: 85 } } },
      { name: 'card', width: 960, formatOptions: { format: 'webp', options: { quality: 92 } } },
      { name: 'large', width: 2560, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 92 } } },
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
