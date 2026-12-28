import type { GlobalConfig } from 'payload'

const sectionHead = (name: string, label: string, defaults: { title: string; titleEm: string; text: string; eyebrow?: string }) => ({
  name,
  label,
  type: 'group' as const,
  fields: [
    ...(defaults.eyebrow !== undefined
      ? [{ name: 'eyebrow', label: 'Sur-titre', type: 'text' as const, defaultValue: defaults.eyebrow, admin: { hidden: true } }]
      : []),
    {
      type: 'row' as const,
      fields: [
        { name: 'title', label: 'Titre', type: 'text' as const, defaultValue: defaults.title, admin: { width: '50%' } },
        { name: 'titleEm', label: 'Suite du titre', type: 'text' as const, defaultValue: defaults.titleEm, admin: { width: '50%' } },
      ],
    },
    { name: 'text', label: 'Texte', type: 'textarea' as const, defaultValue: defaults.text },
  ],
})

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Page d’accueil',
  admin: {
    group: 'Pages du site',
    preview: () => '/',
    description: 'Les textes et photos de la page d’accueil, rangés par partie (onglets ci-dessous). Les prestations, séances à thème, photos et avis s’affichent tout seuls : on les modifie dans leurs propres menus.',
  },
  access: { read: () => true },
  fields: [
    // Cadrage de chaque photo de l'accueil (position et zoom), réglé depuis le mode édition du site.
    // Clé = emplacement (ex. « hero-0 », « about », « prestations-3 »).
    { name: 'cadrages', type: 'json', admin: { hidden: true } },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Haut de page',
          description: 'Le grand titre et les 4 photos tout en haut de l’accueil.',
          fields: [
            // Plus affiché sur le site (MMTB-12) : champ gardé, masqué, pour ne perdre aucun contenu.
            {
              name: 'heroEyebrow',
              label: 'Sur-titre',
              type: 'text',
              defaultValue: 'Grossesse · Naissance · Bébé · Enfant',
              admin: { hidden: true },
            },
            {
              type: 'row',
              fields: [
                { name: 'heroTitle', label: 'Grand titre', type: 'text', defaultValue: 'Les premiers jours passent vite.', admin: { width: '50%' } },
                { name: 'heroTitleEm', label: 'Suite (en couleur)', type: 'text', defaultValue: 'Gardez-en la lumière.', admin: { width: '50%' } },
              ],
            },
            {
              name: 'heroText',
              label: 'Texte',
              type: 'textarea',
              defaultValue:
                'Des portraits doux et sincères, du ventre rond au premier gâteau écrasé, pour garder la trace des petites mains, des grands sourires et de toutes les bouilles qui comptent.',
            },
            {
              name: 'heroImages',
              label: 'Les 4 photos de la mosaïque',
              type: 'array',
              maxRows: 4,
              labels: { singular: 'Photo', plural: 'Photos' },
              admin: { description: 'Dans l’ordre : grande en haut à gauche, petite en bas à gauche, petite en haut à droite, grande en bas à droite.' },
              fields: [{ name: 'image', label: 'Photo', type: 'upload', relationTo: 'media' }],
            },
          ],
        },
        {
          label: 'Sections',
          description: 'Les titres et petits textes au-dessus de chaque partie de l’accueil. Les cartes elles-mêmes se modifient dans « Prestations » et « Séances à thème ».',
          fields: [
            sectionHead('prestations', 'Prestations', {
              title: 'Les',
              titleEm: 'prestations',
              text: 'Chaque séance est pensée au rythme de votre famille : pas de pose forcée, beaucoup de temps, et un café pour les parents.',
            }),
            sectionHead('themes', 'Séances à thème', {
              eyebrow: 'Au fil des saisons',
              title: 'Séances',
              titleEm: 'à thème',
              text: 'Des mini-séances proposées à des dates précises dans l’année, avec un décor créé pour l’occasion. Les dates sont annoncées ici et sur Instagram.',
            }),
            {
              name: 'custom',
              label: 'Carte « Votre idée, sur devis »',
              type: 'group',
              fields: [
                { name: 'show', label: 'Afficher', type: 'checkbox', defaultValue: true },
                {
                  name: 'text',
                  label: 'Texte',
                  type: 'textarea',
                  defaultValue: 'Un thème, un lieu ou un univers qui vous ressemble ? On construit ensemble un shooting sur mesure.',
                },
              ],
            },
            {
              name: 'steps',
              label: 'Comment se passe une séance',
              type: 'array',
              admin: { description: 'Racontées à la suite, à côté de deux photos de la galerie. 4 étapes au maximum.' },
              maxRows: 4,
              labels: { singular: 'Étape', plural: 'Étapes' },
              fields: [
                { name: 'title', label: 'Titre', type: 'text', required: true },
                { name: 'text', label: 'Texte', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          label: 'À propos',
          fields: [
            { name: 'aboutPhoto', label: 'Portrait', type: 'upload', relationTo: 'media' },
            {
              name: 'aboutLead',
              label: 'Présentation',
              type: 'textarea',
              defaultValue: '[Quelques lignes sur votre parcours, votre approche et ce qui vous touche dans la photo de famille.]',
            },
            {
              name: 'aboutText',
              label: 'Second paragraphe',
              type: 'textarea',
              admin: { description: 'Laissez vide pour un texte automatique avec votre ville et votre rayon de déplacement.' },
            },
          ],
        },
        {
          label: 'Contact',
          fields: [
            {
              name: 'contactText',
              label: 'Texte au-dessus des coordonnées',
              type: 'textarea',
              defaultValue:
                'Pour une séance naissance, réservez idéalement pendant la grossesse : on cale une date estimée, et on ajuste à l’arrivée de bébé. Pour un shooting sur mesure, décrivez votre idée et je vous envoie un devis.',
            },
            {
              name: 'successMessage',
              label: 'Message après envoi',
              type: 'textarea',
              admin: { description: 'Affiché quand quelqu’un envoie le formulaire de contact du site (pas celui de Cal).' },
              defaultValue: 'Merci ! Votre demande est bien partie. Je vous réponds sous 48 h.',
            },
          ],
        },
      ],
    },
  ],
}
