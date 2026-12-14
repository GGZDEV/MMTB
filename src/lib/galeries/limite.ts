/**
 * Limitation du nombre de requêtes par IP (en mémoire : suffisant pour un seul serveur).
 * Fenêtre glissante simple : au-delà de `max` requêtes en `fenetreMs`, on refuse (429).
 */
type Compteur = { n: number; debut: number }
const g = globalThis as unknown as { __limites?: Map<string, Compteur> }
const compteurs: Map<string, Compteur> = (g.__limites ??= new Map())

export function adresseIP(req: Request): string {
  const h = req.headers
  return (
    h.get('cf-connecting-ip') ||
    h.get('x-real-ip') ||
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'inconnue'
  )
}

/** true = autorisé. */
export function limiter(cle: string, max: number, fenetreMs: number): boolean {
  const maintenant = Date.now()
  if (compteurs.size > 50_000) for (const [k, c] of compteurs) if (maintenant - c.debut > fenetreMs) compteurs.delete(k)
  const c = compteurs.get(cle)
  if (!c || maintenant - c.debut > fenetreMs) {
    compteurs.set(cle, { n: 1, debut: maintenant })
    return true
  }
  c.n++
  return c.n <= max
}

export function remettreAZero(cle: string): void {
  compteurs.delete(cle)
}

/** Limites par type de route (par IP). */
export const LIMITES = {
  page: { max: 120, fenetreMs: 60_000 },
  pin: { max: 10, fenetreMs: 15 * 60_000 },
  /** Essais de PIN par galerie, toutes IP confondues (contre le devinage distribué). */
  pinGalerie: { max: 30, fenetreMs: 60 * 60_000 },
  fichier: { max: 600, fenetreMs: 60_000 },
  telechargement: { max: 60, fenetreMs: 10 * 60_000 },
  action: { max: 120, fenetreMs: 60_000 },
} as const

export function trop(req: Request, type: keyof typeof LIMITES): Response | null {
  const { max, fenetreMs } = LIMITES[type]
  return limiter(`${type}:${adresseIP(req)}`, max, fenetreMs)
    ? null
    : new Response('Trop de requêtes, réessayez dans quelques minutes.', { status: 429, headers: { 'Retry-After': '60' } })
}
