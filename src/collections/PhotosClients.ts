import type { CollectionConfig, FieldAccess } from 'payload'

import { supprimerFichiers } from '@/lib/galeries/stockage'
import { supprimerVersionsPropres } from '@/lib/galeries/apercus'

const connecte = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)
const cache: { read: FieldAccess; create: FieldAccess; update: FieldAccess } = {
  read: () => false,
  create: () => false,
  update: () => false,
}

/**
 * Photos d'une galerie client. Les fichiers sont hors du dossier public (GALERIES_DIR) :
 * l'original HD tel quel, un aperçu filigrané et une miniature.
 * On ajoute les photos depuis la fiche de la galerie (glisser-déposer), pas ici.
 */
export const PhotosClients: CollectionConfig = {
  slug: 'photos-clients',
  labels: { singular: 'Photo client', plural: 'Photos clients' },
  admin: {
    group: 'Mes clients',
    useAsTitle: 'nomOriginal',
    defaultColumns: ['nomOriginal', 'seance', 'offerte', 'selectionnee', 'traitement'],
    hidden: true,
  },
  access: { create: () => false, read: connecte, update: connecte, delete: connecte },
  defaultSort: ['ordre', 'nomOriginal'],
  hooks: {
    // Photo supprimée : ses fichiers (original, aperçu, miniature, versions sans filigrane) aussi.
    afterDelete: [
      async ({ doc }) => {
        await supprimerVersionsPropres(doc.cheminOriginal)
        await supprimerFichiers(doc.cheminOriginal, doc.cheminApercu, doc.cheminMiniature)
      },
    ],
  },
  fields: [
    { name: 'seance', label: 'Galerie', type: 'relationship', relationTo: 'seances-clients', required: true, index: true },
    { name: 'nomOriginal', label: 'Nom du fichier', type: 'text', required: true },
    { name: 'ordre', label: 'Ordre', type: 'number', defaultValue: 0, index: true },
    {
      name: 'offerte',
      label: 'Offerte',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Comprise dans la séance : téléchargeable tout de suite par le client.' },
    },
    { name: 'selectionnee', label: 'Choisie par le client (supplément)', type: 'checkbox', defaultValue: false },
    { name: 'selectionneeLe', type: 'date', admin: { hidden: true } },
    { name: 'sha256', label: 'Empreinte SHA-256', type: 'text', admin: { readOnly: true } },
    { name: 'taille', label: 'Taille (octets)', type: 'number', admin: { readOnly: true } },
    { name: 'largeur', type: 'number', admin: { readOnly: true } },
    { name: 'hauteur', type: 'number', admin: { readOnly: true } },
    {
      name: 'traitement',
      label: 'Aperçu',
      type: 'select',
      defaultValue: 'en_attente',
      options: [
        { label: 'En préparation', value: 'en_attente' },
        { label: 'Prêt', value: 'pret' },
        { label: 'Erreur', value: 'erreur' },
      ],
      admin: { readOnly: true },
    },
    { name: 'erreurTraitement', type: 'text', admin: { readOnly: true } },
    // Chemins relatifs à GALERIES_DIR (jamais exposés).
    { name: 'cheminOriginal', type: 'text', access: cache, admin: { hidden: true } },
    { name: 'cheminApercu', type: 'text', access: cache, admin: { hidden: true } },
    { name: 'cheminMiniature', type: 'text', access: cache, admin: { hidden: true } },
  ],
}
