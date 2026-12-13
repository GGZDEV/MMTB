import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

/** Vérifie que la requête vient d'un compte admin connecté (cookie de session de /admin). */
export async function adminConnecte(req: Request): Promise<{ payload: Payload; ok: boolean }> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  return { payload, ok: Boolean(user) }
}
