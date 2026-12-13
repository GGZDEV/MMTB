import crypto from 'crypto'
import type { Payload } from 'payload'
import sharp from 'sharp'

/** JPEG de test avec métadonnées EXIF (pour vérifier qu'elles ne sont jamais retirées de l'original). */
export async function jpegDeTest(largeur = 3000, hauteur = 2000): Promise<Buffer> {
  const bruit = crypto.randomBytes(largeur * hauteur * 3)
  return sharp(bruit, { raw: { width: largeur, height: hauteur, channels: 3 } })
    .jpeg({ quality: 95 })
    .withExif({ IFD0: { Copyright: 'Test MMTB', Artist: 'Photographe' } })
    .toBuffer()
}

export const sha256 = (b: Buffer | ArrayBuffer) => crypto.createHash('sha256').update(Buffer.from(b as ArrayBuffer)).digest('hex')

/** En-têtes d'un admin connecté. */
export async function enteteAdmin(payload: Payload): Promise<Record<string, string>> {
  const email = 'admin-galeries@example.com'
  const password = 'test-galeries-123'
  const existe = await payload.find({ collection: 'users', where: { email: { equals: email } } })
  if (!existe.docs.length) await payload.create({ collection: 'users', data: { email, password } })
  const { token } = await payload.login({ collection: 'users', data: { email, password } })
  return { Authorization: `JWT ${token}` }
}

export async function attendre(cond: () => Promise<boolean>, ms = 30_000): Promise<void> {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    if (await cond()) return
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('Délai dépassé')
}
