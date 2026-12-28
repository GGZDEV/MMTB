import type { GlobalConfig } from 'payload'

import { siAvance } from '@/lib/modeAvance'

export const ACCENTS = [
  { label: 'Pêche (par défaut)', value: '#E8B48A' },
  { label: 'Vieux rose', value: '#D9A0A0' },
  { label: 'Or doux', value: '#C9B27C' },
  { label: 'Sauge', value: '#B8C4A8' },
]

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Mes coordonnées',
  admin: {
    group: 'Réglages',
    description: 'Vos coordonnées affichées sur le site, et l’apparence (couleur, logo).',
  },
  access: { read: () => true },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Coordonnées',
          description: 'Affichées dans le bloc contact et en bas de chaque page.',
          fields: [
            {
              name: 'firstName',
              label: 'Prénom de la photographe',
              type: 'text',
              defaultValue: '[PRÉNOM]',
              admin: { description: 'Les textes entre [CROCHETS] sont à remplacer par les vraies informations.' },
            },
            {
              type: 'row',
              fields: [
                { name: 'email', label: 'E-mail', type: 'email', admin: { width: '50%' } },
                { name: 'phone', label: 'Téléphone', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'address', label: 'Adresse du studio', type: 'text' },
            {
              type: 'row',
              fields: [
                { name: 'postalCode', label: 'Code postal', type: 'text', admin: { width: '33%' } },
                { name: 'city', label: 'Ville', type: 'text', admin: { width: '33%' } },
                { name: 'radiusKm', label: 'Rayon de déplacement (km)', type: 'number', admin: { width: '33%' } },
              ],
            },
            { name: 'instagram', label: 'Lien Instagram', type: 'text', admin: { description: 'https://www.instagram.com/…' } },
            { name: 'facebook', label: 'Lien Facebook', type: 'text', admin: { description: 'https://www.facebook.com/…' } },
            {
              name: 'notificationEmail',
              label: 'E-mail qui reçoit les demandes',
              type: 'email',
              admin: { description: 'Si vide, l’e-mail ci-dessus est utilisé.' },
            },
          ],
        },
        {
          label: 'Apparence',
          fields: [
            {
              name: 'accent',
              label: 'Couleur d’accent',
              type: 'select',
              defaultValue: '#E8B48A',
              options: ACCENTS,
              admin: { description: 'Couleur des boutons, de la fin du grand titre de l’accueil et des petits détails.' },
            },
            {
              name: 'logo',
              label: 'Logo',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Affiché dans l’en-tête et le pied de page. Image PNG carrée au fond transparent, en clair (le site est sombre). Vide = logo fourni avec le site.',
              },
            },
          ],
        },
        {
          label: 'Filigrane',
          description:
            'Protection des photos non payées dans les galeries clients. Les photos offertes ou payées s’affichent sans filigrane. Les changements s’appliquent aux photos déposées ensuite.',
          fields: [
            {
              name: 'filigraneTexte',
              label: 'Texte du filigrane',
              type: 'text',
              admin: { placeholder: 'Montre moi ta bouille !', description: 'Vide = nom du studio.' },
            },
            {
              name: 'filigraneForce',
              label: 'Force du filigrane',
              type: 'select',
              defaultValue: 'normal',
              options: [
                { label: 'Léger (plus joli, plus facile à effacer)', value: 'leger' },
                { label: 'Normal (conseillé)', value: 'normal' },
                { label: 'Fort (très difficile à effacer)', value: 'fort' },
              ],
            },
            {
              name: 'filigraneNomClient',
              label: 'Ajouter le nom du client sur les aperçus (ex. « Aperçu – Famille Martin »)',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Dissuade de partager une photo non payée, et permet de savoir d’où vient une fuite.' },
            },
            {
              name: 'filigraneLogo',
              label: 'Mettre aussi le logo au centre de la photo',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Utilise le logo de l’onglet « Apparence » (ou celui fourni avec le site).' },
            },
          ],
        },
        {
          label: 'Réservation (Cal)',
          admin: { condition: siAvance },
          description:
            'Branchez votre agenda Cal pour que les familles choisissent un créneau directement sur le site.',
          fields: [
            {
              name: 'calOrigin',
              label: 'Adresse de votre Cal',
              type: 'text',
              admin: { description: 'Ex. : https://cal-mmtb.ggz.ovh (sans / à la fin). Laissez vide pour Cal.com.' },
            },
            {
              name: 'calLink',
              label: 'Lien de l’événement',
              type: 'text',
              admin: {
                description:
                  'La fin de l’adresse de réservation, ex. : mmtb/seance-photos-noel (ou forms/… pour un formulaire de routage). Vide = Cal masqué.',
              },
            },
            {
              name: 'calDisplay',
              label: 'Affichage sur le site',
              type: 'radio',
              defaultValue: 'inline',
              options: [
                { label: 'Formulaire Cal intégré dans le bloc contact (remplace le formulaire du site)', value: 'inline' },
                { label: 'Formulaire du site + bouton qui ouvre Cal par-dessus', value: 'button' },
              ],
              admin: {
                description:
                  'Si « Lien de l’événement » est vide, c’est toujours le formulaire du site qui s’affiche.',
              },
            },
            {
              name: 'calButtonLabel',
              label: 'Texte du bouton',
              type: 'text',
              defaultValue: 'Choisir un créneau en ligne',
              admin: { condition: (data) => data?.calDisplay === 'button' },
            },
          ],
        },
        {
          label: 'Référencement',
          admin: { condition: siAvance },
          fields: [
            {
              name: 'siteTitle',
              label: 'Titre du site (Google)',
              type: 'text',
              defaultValue: 'Montre moi ta bouille ! Photographe grossesse, naissance, bébé et enfant',
            },
            {
              name: 'siteDescription',
              label: 'Description (Google)',
              type: 'textarea',
              defaultValue:
                'Séances photo grossesse, naissance, bébé, enfant, bain de lait et smash the cake. Des portraits doux et sincères, au studio, à domicile ou en extérieur.',
            },
            { name: 'shareImage', label: 'Image de partage (réseaux sociaux)', type: 'upload', relationTo: 'media', admin: { description: 'Affichée quand on partage un lien du site. Vide = image fournie avec le site.' } },
          ],
        },
        {
          label: 'Statistiques',
          admin: { condition: siAvance },
          description:
            'Statistiques de visite sans cookies (Umami ou Plausible) : pas besoin de bandeau cookies.',
          fields: [
            {
              name: 'analyticsProvider',
              label: 'Outil',
              type: 'select',
              defaultValue: 'none',
              options: [
                { label: 'Aucun', value: 'none' },
                { label: 'Umami', value: 'umami' },
                { label: 'Plausible', value: 'plausible' },
              ],
            },
            {
              name: 'analyticsScriptUrl',
              label: 'Adresse du script',
              type: 'text',
              admin: {
                condition: (_, s) => s?.analyticsProvider !== 'none',
                description: 'Umami : https://stats.mondomaine.fr/script.js · Plausible : https://plausible.io/js/script.js',
              },
            },
            {
              name: 'analyticsSiteId',
              label: 'Identifiant du site (Umami uniquement)',
              type: 'text',
              admin: { condition: (_, s) => s?.analyticsProvider === 'umami' },
            },
          ],
        },
      ],
    },
  ],
}
