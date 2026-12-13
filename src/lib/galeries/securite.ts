import crypto from 'crypto'

/**
 * Outils de sécurité des galeries clients.
 * - Le lien (token) n'est jamais stocké en clair : on garde son empreinte (pour le retrouver)
 *   et une version chiffrée (pour l'afficher dans l'admin).
 * - Le PIN est aussi chiffré. La clé de chiffrement dérive de PAYLOAD_SECRET :
 *   une copie volée de la base seule ne suffit pas à ouvrir les galeries.
 */

function cle(): Buffer {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret) throw new Error('PAYLOAD_SECRET manquant : impossible de protéger les galeries clients.')
  return crypto.createHash('sha256').update(`galeries-clients:${secret}`).digest()
}

/** 32 octets aléatoires, encodés en base64url (43 caractères). */
export function nouveauToken(): string {
  return crypto.randomBytes(32).toString('base64url')
}

/** PIN à 6 chiffres, tiré uniformément. */
export function nouveauPin(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0')
}

/** Empreinte du token, utilisée pour retrouver une séance sans stocker le token en clair. */
export function empreinteToken(token: string): string {
  return crypto.createHmac('sha256', cle()).update(token).digest('hex')
}

/** Format attendu d'un token (évite toute requête inutile en base). */
export function tokenValide(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token)
}

export function chiffrer(texte: string): string {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv('aes-256-gcm', cle(), iv)
  const donnees = Buffer.concat([c.update(texte, 'utf8'), c.final()])
  return [iv, c.getAuthTag(), donnees].map((b) => b.toString('base64url')).join('.')
}

export function dechiffrer(valeur: string | null | undefined): string | null {
  if (!valeur) return null
  try {
    const [iv, tag, donnees] = valeur.split('.').map((s) => Buffer.from(s, 'base64url'))
    const d = crypto.createDecipheriv('aes-256-gcm', cle(), iv)
    d.setAuthTag(tag)
    return Buffer.concat([d.update(donnees), d.final()]).toString('utf8')
  } catch {
    return null
  }
}

/** Comparaison en temps constant (le temps de réponse ne révèle rien sur le PIN). */
export function egalTempsConstant(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest()
  const hb = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(ha, hb) && a.length === b.length
}

/** Signature HMAC (cookie de session de galerie). */
export function signer(valeur: string): string {
  return crypto.createHmac('sha256', cle()).update(`cookie:${valeur}`).digest('base64url')
}
