import type { CollectionConfig } from 'payload'

import { calEventField } from '@/fields/calEvent'
import { slugField } from '@/fields/slug'

export const Themes: CollectionConfig = {
  slug: 'themes',
  labels: { singular: 'Séance à thème', plural: 'Séances à thème' },
  orderable: true,
  admin: {
    group: 'Mon site',
    useAsTitle: 'title',
    preview: (doc) => `/seances-a-theme/${doc.slug}`,
    defaultColumns: ['title', 'period', 'promoStart', 'promoEnd'],
    description:
      'Les mini-séances saisonnières (Noël, forêt…). Renseignez des dates de mise en avant : le bandeau en haut du site s’affiche tout seul pendant cette période.',
  },
  access: { read: () => true },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Carte',
          description: 'Ce qui apparaît dans la liste des séances à thème.',
          fields: [
            { name: 'title', label: 'Nom', type: 'text', required: true },
            {
              name: 'period',
              label: 'Période (texte)',
              type: 'text',
              admin: { description: 'Ex. : Novembre – décembre' },
            },
            { name: 'excerpt', label: 'Texte court', type: 'textarea', required: true },
            { name: 'image', label: 'Photo', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          label: 'Mise en avant',
          description:
            'Pour annoncer la séance : choisissez une date de début et de fin. Entre ces deux dates, un bandeau en haut du site et un grand bloc « En ce moment » sur l’accueil apparaissent tout seuls, puis disparaissent après la date de fin. Laissez vide pour ne pas l’annoncer.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'promoStart',
                  label: 'Début de la mise en avant',
                  type: 'date',
                  admin: { width: '50%', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
                },
                {
                  name: 'promoEnd',
                  label: 'Fin de la mise en avant',
                  type: 'date',
                  admin: { width: '50%', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
                },
              ],
            },
            {
              name: 'bannerText',
              label: 'Texte du bandeau',
              type: 'text',
              admin: { description: 'Ex. : Mini-séances de Noël ouvertes' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'headline',
                  label: 'Titre du bloc',
                  type: 'text',
                  admin: { width: '50%', description: 'Ex. : Les mini-séances' },
                },
                {
                  name: 'headlineEm',
                  label: 'Suite du titre (en italique)',
                  type: 'text',
                  admin: { width: '50%', description: 'Ex. : de Noël' },
                },
              ],
            },
            { name: 'promoText', label: 'Texte du bloc', type: 'textarea' },
            {
              name: 'datesLabel',
              label: 'Dates des séances',
              type: 'text',
              admin: { description: 'Affiché après « Places limitées · ». Ex. : 29 nov., 6 et 7 déc.' },
            },
            {
              name: 'details',
              label: 'Points clés',
              type: 'array',
              labels: { singular: 'Point', plural: 'Points' },
              fields: [{ name: 'item', label: 'Point', type: 'text', required: true }],
            },
            { name: 'priceLabel', label: 'Tarif de la séance', type: 'text' },
          ],
        },
        {
          label: 'Page détaillée',
          fields: [{ name: 'body', label: 'Texte de la page', type: 'richText' }],
        },
      ],
    },
    slugField(),
    calEventField(),
  ],
}
