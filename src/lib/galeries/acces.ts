import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import type { PhotosClient, SeancesClient } from '@/payload-types'

import { calculerMontant, euroVersCentimes, normaliserTarif, type Recapitulatif, type Tarif } from './montant'
import { dechiffrer, egalTempsConstant, empreinteToken, signer, tokenValide } from './securite'

/** Règles d'accès d'une galerie client : token, PIN (session par cookie), expiration, droits de téléchargement. */

export const COOKIE_SESSION = 'mmtb_galerie'
const DUREE_SESSION_S = 7 * 86_400

export async function payloadGaleries(): Promise<Payload> {
  return getPayload({ config })
}

export async function trouverSeance(payload: Payload, token: string): Promise<SeancesClient | null> {
  if (!tokenValide(token)) return null
  const res = await payload.find({
    collection: 'seances-clients',
    where: { tokenEmpreinte: { equals: empreinteToken(token) } },
    limit: 1,
    depth: 0,
  })
  const s = res.docs[0]
  // Une galerie en brouillon n'est pas encore visible par le client.
  return s && s.statut !== 'brouillon' ? s : null
}

export function estExpiree(s: Pick<SeancesClient, 'expireLe' | 'statut'>, maintenant = new Date()): boolean {
  return s.statut === 'expiree' || new Date(s.expireLe) < maintenant
}

export function estVerrouillee(s: Pick<SeancesClient, 'statut'>): boolean {
  return s.statut === 'validee' || s.statut === 'payee'
}

export function pinCorrect(s: SeancesClient, pin: string): boolean {
  const attendu = dechiffrer(s.pinChiffre)
  return Boolean(attendu) && egalTempsConstant(String(pin).trim(), attendu!)
}

/** Valeur du cookie : liée à la séance ET à la version du PIN (régénérer le PIN coupe les sessions). */
export function creerSession(s: SeancesClient): { valeur: string; maxAge: number } {
  const exp = Math.floor(Date.now() / 1000) + DUREE_SESSION_S
  const charge = `${s.id}.${s.pinVersion ?? 1}.${exp}`
  return { valeur: `${charge}.${signer(`${charge}.${s.tokenEmpreinte}`)}`, maxAge: DUREE_SESSION_S }
}

export function sessionValide(s: SeancesClient, valeur: string | undefined | null): boolean {
  if (!s.pinActif) return true
  if (!valeur) return false
  const [id, version, exp, sig] = valeur.split('.')
  if (Number(id) !== s.id || Number(version) !== (s.pinVersion ?? 1)) return false
  if (Number(exp) * 1000 < Date.now()) return false
  return egalTempsConstant(sig ?? '', signer(`${id}.${version}.${exp}.${s.tokenEmpreinte}`))
}

export function lireCookie(req: Request, nom = COOKIE_SESSION): string | undefined {
  const brut = req.headers.get('cookie') || ''
  for (const part of brut.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === nom) return decodeURIComponent(v.join('='))
  }
}

export function cookieSession(token: string, valeur: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return `${COOKIE_SESSION}=${encodeURIComponent(valeur)}; Path=/galerie/${token}; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`
}

/** Une photo est téléchargeable en HD si elle est offerte, ou choisie ET la séance payée. */
export function peutTelecharger(s: Pick<SeancesClient, 'statut'>, p: Pick<PhotosClient, 'offerte' | 'selectionnee'>): boolean {
  if (p.offerte) return true
  return Boolean(p.selectionnee) && s.statut === 'payee'
}

export async function photosDeLaSeance(payload: Payload, seanceId: number): Promise<PhotosClient[]> {
  const res = await payload.find({
    collection: 'photos-clients',
    where: { seance: { equals: seanceId } },
    sort: ['ordre', 'nomOriginal'],
    limit: 0,
    depth: 0,
  })
  return res.docs
}

export function tarifDeLaSeance(s: Pick<SeancesClient, 'prixUnitaire' | 'offerteToutesLes'>): Tarif {
  return normaliserTarif({ prixUnitaireCentimes: euroVersCentimes(s.prixUnitaire), offerteToutesLes: s.offerteToutesLes ?? 0 })
}

export function recapitulatif(s: SeancesClient, photos: PhotosClient[]): Recapitulatif {
  return calculerMontant(photos, tarifDeLaSeance(s))
}

const ENTETES_PRIVES = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'private, no-store',
}

export function json(donnees: unknown, status = 200, entetes: Record<string, string> = {}): Response {
  return Response.json(donnees, { status, headers: { ...ENTETES_PRIVES, ...entetes } })
}

type Contexte = { payload: Payload; seance: SeancesClient }

/**
 * Contrôle commun des routes de la galerie : token valide, galerie non expirée, PIN si activé.
 * Renvoie soit le contexte, soit la réponse d'erreur à renvoyer.
 */
export async function controlerAcces(req: Request, token: string): Promise<Contexte | Response> {
  const payload = await payloadGaleries()
  const seance = await trouverSeance(payload, token)
  if (!seance) return json({ erreur: 'Galerie introuvable.' }, 404)
  if (estExpiree(seance)) return json({ erreur: 'Galerie expirée.' }, 410)
  if (!sessionValide(seance, lireCookie(req))) return json({ erreur: 'Code PIN requis.' }, 401)
  return { payload, seance }
}
