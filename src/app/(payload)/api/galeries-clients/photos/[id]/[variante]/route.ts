import { adminConnecte } from '@/lib/galeries/admin'
import { envoyerFichier } from '@/lib/galeries/envoiFichier'

/** Miniature / aperçu / original d'une photo client, pour l'admin uniquement. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; variante: string }> }) {
  const { payload, ok } = await adminConnecte(req)
  if (!ok) return new Response('Connexion requise', { status: 401 })
  const { id, variante } = await params
  const photo = await payload.findByID({ collection: 'photos-clients', id: Number(id), depth: 0 }).catch(() => null)
  if (!photo) return new Response('Introuvable', { status: 404 })
  if (variante === 'miniature') return envoyerFichier(photo.cheminMiniature, { cache: 'private, max-age=3600' })
  if (variante === 'apercu') return envoyerFichier(photo.cheminApercu, { cache: 'private, max-age=3600' })
  if (variante === 'original') return envoyerFichier(photo.cheminOriginal, { nomTelechargement: photo.nomOriginal })
  return new Response('Introuvable', { status: 404 })
}
