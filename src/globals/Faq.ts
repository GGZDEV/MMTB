import type { GlobalConfig } from 'payload'

export const Faq: GlobalConfig = {
  slug: 'faq',
  label: 'Questions fréquentes',
  admin: { group: 'Pages' },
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
