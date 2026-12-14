import type { CollectionConfig, FieldAccess } from 'payload'

import { chiffrer, empreinteToken, nouveauPin, nouveauToken } from '@/lib/galeries/securite'
import { supprimerDossierSeance } from '@/lib/galeries/stockage'
import { siAvance } from '@/lib/modeAvance'

const connecte = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)
/** Champs techniques : jamais renvoyés par l'API, seulement lus par le code du serveur. */
const cache: { read: FieldAccess; create: FieldAccess; update: FieldAccess } = {
  read: () => false,
  create: () => false,
  update: () => false,
}

export const STATUTS_SEANCE = [
  { label: 'Brouillon', value: 'brouillon' },
  { label: 'Envoyée au client', value: 'envoyee' },
  { label: 'Sélection validée', value: 'validee' },
  { label: 'Payée (tout débloqué)', value: 'payee' },
  { label: 'Expirée', value: 'expiree' },
] as const

export const JOURS_VALIDITE_PAR_DEFAUT = 60

/**
 * Une séance = une galerie privée pour un client (lien unique + PIN facultatif).
 * Les photos sont dans « Photos clients ». Tout est réservé aux comptes admin.
 */
export const SeancesClients: CollectionConfig = {
  slug: 'seances-clients',
  labels: { singular: 'Galerie client', plural: 'Galeries clients' },
  admin: {
    group: 'Mes clients',
    useAsTitle: 'nomClient',
    defaultColumns: ['nomClient', 'statut', 'expireLe', 'createdAt'],
    description:
      'Une galerie privée par séance. Le client reçoit un lien unique (et un code PIN que vous lui donnez vous-même), choisit ses photos en supplément, puis vous débloquez après paiement.',
  },
  access: { create: connecte, read: connecte, update: connecte, delete: connecte },
  hooks: {
    // Galerie supprimée : ses photos et tout son dossier de fichiers aussi.
    beforeDelete: [
      async ({ req, id }) => {
        await req.payload.delete({ collection: 'photos-clients', where: { seance: { equals: id } }, req })
        await supprimerDossierSeance(id)
      },
    ],
    beforeChange: [
      ({ data, operation }) => {
        // À la création : lien et PIN générés automatiquement.
        if (operation === 'create') {
          const token = nouveauToken()
          data.tokenEmpreinte = empreinteToken(token)
          data.tokenChiffre = chiffrer(token)
          data.pinChiffre = chiffrer(nouveauPin())
          data.pinVersion = 1
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'panneau',
      type: 'ui',
      admin: { components: { Field: '/components/galeries/admin/PanneauSeance#PanneauSeance' } },
    },
    {
      name: 'statut',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'brouillon',
      options: [...STATUTS_SEANCE],
      admin: { position: 'sidebar', readOnly: true, description: 'Change automatiquement selon les actions.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'nomClient', label: 'Nom du client', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'email', label: 'E-mail du client', type: 'email', required: true, admin: { width: '50%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'photosOffertes',
          label: 'Photos offertes (incluses)',
          type: 'number',
          required: true,
          defaultValue: 5,
          min: 0,
          admin: {
            width: '33%',
            description: 'Nombre de photos comprises dans la séance. Vous cochez vous-même lesquelles.',
          },
        },
        {
          name: 'prixUnitaire',
          label: 'Prix d’une photo en plus (€)',
          type: 'number',
          required: true,
          defaultValue: 15,
          min: 0,
          admin: { width: '33%', step: 0.5 },
        },
        {
          name: 'offerteToutesLes',
          label: 'Tarif dégressif : 1 photo offerte toutes les…',
          type: 'number',
          defaultValue: 5,
          min: 0,
          admin: {
            width: '33%',
            description: 'Ex. 5 : sur 5 photos ajoutées, la 5e est offerte. Mettez 0 pour un prix fixe.',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'expireLe',
          label: 'Date d’expiration',
          type: 'date',
          required: true,
          defaultValue: () => new Date(Date.now() + JOURS_VALIDITE_PAR_DEFAUT * 86_400_000).toISOString(),
          admin: { width: '33%', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
        },
      ],
    },
    {
      name: 'pinActif',
      label: 'Protéger par un code PIN',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Conseillé. Le PIN n’est jamais envoyé par e-mail : transmettez-le par SMS ou de vive voix.' },
    },
    { name: 'notes', label: 'Notes (privées)', type: 'textarea', admin: { description: 'Pour vous seulement : le client ne les voit jamais.' } },
    {
      name: 'televersement',
      type: 'ui',
      admin: { components: { Field: '/components/galeries/admin/Televersement#Televersement' } },
    },
    {
      name: 'paiement',
      label: 'Paiement',
      type: 'group',
      admin: {
        description: 'Rempli automatiquement (le montant est aussi affiché en haut de la fiche). Prévu pour brancher un paiement en ligne plus tard.',
        condition: siAvance,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'statut',
              label: 'Statut du paiement',
              type: 'select',
              defaultValue: 'aucun',
              options: [
                { label: 'Rien à payer / pas encore validé', value: 'aucun' },
                { label: 'En attente', value: 'en_attente' },
                { label: 'Reçu', value: 'recu' },
              ],
              admin: { width: '33%', readOnly: true },
            },
            {
              name: 'mode',
              label: 'Mode',
              type: 'select',
              defaultValue: 'manuel',
              options: [{ label: 'Hors site (virement, sur place…)', value: 'manuel' }],
              admin: { width: '33%' },
            },
            { name: 'reference', label: 'Référence', type: 'text', admin: { width: '33%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'nbSupplements', label: 'Photos en supplément', type: 'number', admin: { width: '33%', readOnly: true } },
            {
              name: 'montantAttenduCentimes',
              label: 'Montant attendu (centimes)',
              type: 'number',
              admin: { width: '33%', readOnly: true },
            },
            {
              name: 'montantRecuCentimes',
              label: 'Montant reçu (centimes)',
              type: 'number',
              admin: { width: '33%', readOnly: true },
            },
          ],
        },
        { name: 'recuLe', label: 'Reçu le', type: 'date', admin: { readOnly: true } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Historique',
      admin: { initCollapsed: true },
      fields: [
        { name: 'envoyeeLe', label: 'Envoyée le', type: 'date', admin: { readOnly: true } },
        { name: 'selectionValideeLe', label: 'Sélection validée le', type: 'date', admin: { readOnly: true } },
        { name: 'debloqueeLe', label: 'Débloquée le', type: 'date', admin: { readOnly: true } },
        { name: 'fichiersPurgesLe', label: 'Fichiers supprimés le', type: 'date', admin: { readOnly: true } },
      ],
    },
    // Champs techniques (invisibles, non exposés par l'API).
    { name: 'tokenEmpreinte', type: 'text', unique: true, index: true, access: cache, admin: { hidden: true } },
    { name: 'tokenChiffre', type: 'text', access: cache, admin: { hidden: true } },
    { name: 'pinChiffre', type: 'text', access: cache, admin: { hidden: true } },
    { name: 'pinVersion', type: 'number', defaultValue: 1, access: cache, admin: { hidden: true } },
  ],
}
