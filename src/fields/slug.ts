import type { Field } from 'payload'

import { siAvance } from '@/lib/modeAvance'

/** Transforme « Smash the cake » en « smash-the-cake ». */
export const slugify = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Champ « adresse de la page », rempli automatiquement depuis le titre s'il est vide. */
export const slugField = (sourceField = 'title'): Field => ({
  name: 'slug',
  label: 'Adresse de la page',
  type: 'text',
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    condition: siAvance,
    description: 'Rempli automatiquement depuis le titre. À ne changer qu’en connaissance de cause (les anciens liens ne marcheront plus).',
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.trim()) return slugify(value)
        const source = data?.[sourceField]
        return typeof source === 'string' ? slugify(source) : value
      },
    ],
  },
})
