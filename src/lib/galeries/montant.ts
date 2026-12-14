/**
 * Calcul du montant d'une sélection.
 * - Les photos « offertes » (cochées par la photographe) sont comprises dans la séance.
 * - Le client ajoute des photos parmi les autres, au prix unitaire de la séance.
 * - Tarif dégressif : 1 photo ajoutée sur N est offerte (N réglable par séance, 0 = pas de remise).
 *   Ex. 15 € et N = 5 : 4 photos = 60 €, 5 photos = 60 €, 10 photos = 120 €.
 * Tous les montants sont en centimes (pas d'erreur d'arrondi). Le même calcul sert
 * à l'affichage côté client et à l'enregistrement côté serveur.
 */

export type PhotoPourCalcul = { offerte?: boolean | null; selectionnee?: boolean | null }

export type Tarif = {
  prixUnitaireCentimes: number
  /** 1 photo ajoutée offerte toutes les N (0 = pas de remise). */
  offerteToutesLes: number
}

export type Recapitulatif = Tarif & {
  /** Photos comprises dans la séance. */
  offertes: number
  /** Photos ajoutées par le client. */
  supplements: number
  /** Parmi les photos ajoutées, combien sont gratuites grâce au tarif dégressif. */
  gratuites: number
  montantSansRemiseCentimes: number
  economieCentimes: number
  montantCentimes: number
}

export function euroVersCentimes(euros: number | null | undefined): number {
  const n = Number(euros)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0
}

export function normaliserTarif(t: Partial<Tarif>): Tarif {
  const prix = Math.max(0, Math.round(Number(t.prixUnitaireCentimes) || 0))
  const n = Math.floor(Number(t.offerteToutesLes) || 0)
  // « 1 sur 1 » rendrait tout gratuit : on l'ignore.
  return { prixUnitaireCentimes: prix, offerteToutesLes: n >= 2 ? n : 0 }
}

/** Prix de n photos ajoutées. */
export function prixPour(n: number, tarif: Tarif): { montantCentimes: number; gratuites: number; montantSansRemiseCentimes: number } {
  const t = normaliserTarif(tarif)
  const nb = Math.max(0, Math.floor(n))
  const gratuites = t.offerteToutesLes ? Math.floor(nb / t.offerteToutesLes) : 0
  return {
    gratuites,
    montantSansRemiseCentimes: nb * t.prixUnitaireCentimes,
    montantCentimes: (nb - gratuites) * t.prixUnitaireCentimes,
  }
}

export function calculerMontant(photos: PhotoPourCalcul[], tarif: Tarif): Recapitulatif {
  const t = normaliserTarif(tarif)
  const offertes = photos.filter((p) => p.offerte).length
  const supplements = photos.filter((p) => !p.offerte && p.selectionnee).length
  const prix = prixPour(supplements, t)
  return {
    ...t,
    offertes,
    supplements,
    gratuites: prix.gratuites,
    montantSansRemiseCentimes: prix.montantSansRemiseCentimes,
    economieCentimes: prix.montantSansRemiseCentimes - prix.montantCentimes,
    montantCentimes: prix.montantCentimes,
  }
}

export function formatEuros(centimes: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: centimes % 100 === 0 ? 0 : 2,
  }).format(centimes / 100)
}
