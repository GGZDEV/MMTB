import { cookieSession, creerSession, estExpiree, json, payloadGaleries, pinCorrect, trouverSeance } from '@/lib/galeries/acces'
import { adresseIP, LIMITES, limiter, remettreAZero, trop } from '@/lib/galeries/limite'

/** Vérifie le PIN et ouvre une session (cookie httpOnly) pour cette galerie. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const refus = trop(req, 'pin')
  if (refus) return refus
  const { token } = await params
  const payload = await payloadGaleries()
  const seance = await trouverSeance(payload, token)
  if (!seance) return json({ erreur: 'Galerie introuvable.' }, 404)
  if (estExpiree(seance)) return json({ erreur: 'Galerie expirée.' }, 410)

  // Limite aussi par galerie, toutes adresses confondues.
  const { max, fenetreMs } = LIMITES.pinGalerie
  if (!limiter(`pin-galerie:${seance.id}`, max, fenetreMs)) {
    return json({ erreur: 'Trop d’essais. Réessayez plus tard ou contactez le photographe.' }, 429)
  }
  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string }
  if (!seance.pinActif || !pin || !pinCorrect(seance, pin)) {
    return json({ erreur: 'Code incorrect.' }, 403)
  }
  remettreAZero(`pin:${adresseIP(req)}`)
  const { valeur, maxAge } = creerSession(seance)
  return json({ ok: true }, 200, { 'Set-Cookie': cookieSession(token, valeur, maxAge) })
}
