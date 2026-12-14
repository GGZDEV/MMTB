import type { GlobalConfig } from 'payload'

export const Faq: GlobalConfig = {
  slug: 'faq',
  label: 'Questions fréquentes',
  admin: {
    group: 'Pages du site',
    preview: () => '/faq',
    description: 'La page « Questions fréquentes ». Bouton « Ajouter Question » en bas pour en créer une ; attrapez la poignée ⋮⋮ pour changer l’ordre.',
  },
  access: { read: () => true },
  fields: [
    {
      name: 'intro',
      label: 'Introduction',
      type: 'textarea',
      defaultValue: 'Tout ce qu’on me demande souvent avant une séance. Une autre question ? Écrivez-moi.',
    },
    {
      name: 'items',
      label: 'Questions',
      type: 'array',
      labels: { singular: 'Question', plural: 'Questions' },
      fields: [
        { name: 'question', label: 'Question', type: 'text', required: true },
        { name: 'answer', label: 'Réponse', type: 'textarea', required: true },
      ],
    },
  ],
}
