/**
 * Calcul du montant d'une sélection.
 * Les photos « offertes » sont choisies par la photographe et toujours incluses.
 * Le client choisit en plus des photos parmi les autres : chacune est payante au prix unitaire.
 * Tous les montants sont en centimes (pas d'erreur d'arrondi).
 */

export type PhotoPourCalcul = { offerte?: boolean | null; selectionnee?: boolean | null }

export type Recapitulatif = {
  offertes: number
  supplements: number
  prixUnitaireCentimes: number
  montantCentimes: number
}

export function euroVersCentimes(euros: number | null | undefined): number {
  const n = Number(euros)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0
}

export function calculerMontant(photos: PhotoPourCalcul[], prixUnitaireCentimes: number): Recapitulatif {
  const prix = Math.max(0, Math.round(prixUnitaireCentimes || 0))
  const offertes = photos.filter((p) => p.offerte).length
  const supplements = photos.filter((p) => !p.offerte && p.selectionnee).length
  return { offertes, supplements, prixUnitaireCentimes: prix, montantCentimes: supplements * prix }
}

export function formatEuros(centimes: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: centimes % 100 === 0 ? 0 : 2,
  }).format(centimes / 100)
}
