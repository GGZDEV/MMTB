import type { CollectionConfig } from 'payload'

export const LIEUX = ['Au studio', 'À domicile', 'En extérieur', 'Je ne sais pas encore'] as const
export const SOURCES = [
  'Instagram',
  'Facebook',
  'Google',
  'Bouche-à-oreille',
  'Maternité / professionnel de santé',
  'Autre',
] as const

/** Demandes envoyées depuis le formulaire de contact. Lecture réservée au back-office. */
export const Requests: CollectionConfig = {
  slug: 'requests',
  labels: { singular: 'Demande de contact', plural: 'Demandes de contact' },
  admin: {
    group: 'Mes clients',
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'status', 'sessionType', 'wishedDate', 'createdAt'],
    description: 'Les messages reçus par le formulaire de contact du site (les réservations faites dans Cal arrivent, elles, dans Cal). Ouvrez une demande puis changez son « Statut » à droite pour vous y retrouver.',
  },
  defaultSort: '-createdAt',
  access: {
    // Les visiteurs passent par le formulaire du site (côté serveur), jamais par l'API directement.
    create: ({ req }) => Boolean(req.user),
    read: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'Nouvelle', value: 'new' },
        { label: 'En cours', value: 'in-progress' },
        { label: 'Réservée', value: 'booked' },
        { label: 'Classée', value: 'archived' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'fullName',
      type: 'text',
      admin: { hidden: true },
      hooks: {
        beforeChange: [({ siblingData }) => `${siblingData.firstName ?? ''} ${siblingData.lastName ?? ''}`.trim()],
      },
    },
    {
      type: 'row',
      fields: [
        { name: 'firstName', label: 'Prénom', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'lastName', label: 'Nom', type: 'text', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', label: 'E-mail', type: 'email', required: true, admin: { width: '50%' } },
        { name: 'phone', label: 'Téléphone', type: 'text', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'sessionType', label: 'Type de séance', type: 'text', admin: { width: '33%' } },
        { name: 'wishedDate', label: 'Date souhaitée / terme', type: 'text', admin: { width: '33%' } },
        {
          name: 'place',
          label: 'Lieu',
          type: 'select',
          options: LIEUX.map((l) => ({ label: l, value: l })),
          admin: { width: '33%' },
        },
      ],
    },
    {
      name: 'source',
      label: 'Comment nous avez-vous connus ?',
      type: 'select',
      options: SOURCES.map((s) => ({ label: s, value: s })),
    },
    { name: 'message', label: 'Message', type: 'textarea' },
    {
      name: 'consent',
      label: 'Consentement RGPD donné',
      type: 'checkbox',
      required: true,
      admin: { readOnly: true },
    },
    { name: 'notes', label: 'Notes internes', type: 'textarea', admin: { description: 'Visible uniquement ici.' } },
  ],
}
