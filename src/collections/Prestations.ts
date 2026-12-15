import type { CollectionConfig } from 'payload'

import { calEventField } from '@/fields/calEvent'
import { slugField } from '@/fields/slug'

export const Prestations: CollectionConfig = {
  slug: 'prestations',
  labels: { singular: 'Prestation', plural: 'Prestations' },
  orderable: true,
  admin: {
    group: 'Mon site',
    useAsTitle: 'title',
    // Icône « Aperçu » (à côté d'Enregistrer) : ouvre la page sur le site.
    preview: (doc) => `/prestations/${doc.slug}`,
    defaultColumns: ['title', 'priceLabel', 'showOnHome'],
    description:
      'Les séances proposées toute l’année (naissance, grossesse…). Cliquez sur un nom pour le modifier. Pour changer l’ordre sur le site : attrapez une ligne par la poignée ⋮⋮ et glissez-la.',
  },
  access: { read: () => true },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Carte',
          description: 'Ce qui apparaît sur la page d’accueil et dans la liste des prestations.',
          fields: [
            { name: 'title', label: 'Nom de la prestation', type: 'text', required: true },
            {
              name: 'excerpt',
              label: 'Texte court',
              type: 'textarea',
              required: true,
              admin: { description: 'Une ou deux phrases.' },
            },
            { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media' },
            {
              name: 'priceLabel',
              label: 'Tarif affiché',
              type: 'text',
              admin: { description: 'Affiché après « À partir de ». Ex. : 180 €' },
            },
            {
              name: 'showOnHome',
              label: 'Afficher sur la page d’accueil',
              type: 'checkbox',
              defaultValue: true,
            },
          ],
        },
        {
          label: 'Page détaillée',
          description: 'La page qui s’ouvre quand on clique sur la prestation.',
          fields: [
            {
              name: 'intro',
              label: 'Accroche',
              type: 'textarea',
              admin: { description: 'Paragraphe d’introduction en haut de la page.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'duration', label: 'Durée', type: 'text', admin: { width: '33%', description: 'Ex. : 2 à 3 h' } },
                { name: 'photosCount', label: 'Photos livrées', type: 'text', admin: { width: '33%', description: 'Ex. : 15 photos' } },
                { name: 'location', label: 'Lieu', type: 'text', admin: { width: '33%', description: 'Ex. : Studio ou domicile' } },
              ],
            },
            {
              name: 'included',
              label: 'Ce qui est inclus',
              type: 'array',
              labels: { singular: 'Élément', plural: 'Éléments' },
              fields: [{ name: 'item', label: 'Élément', type: 'text', required: true }],
            },
            { name: 'body', label: 'Texte de la page', type: 'richText' },
          ],
        },
      ],
    },
    slugField(),
    calEventField(),
  ],
}
