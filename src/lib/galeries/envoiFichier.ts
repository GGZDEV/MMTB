import fs from 'fs'
import { Readable } from 'stream'

import { cheminAbsolu } from './stockage'

/** Renvoie un fichier du stockage privé, en flux, sans le modifier. */
export async function envoyerFichier(
  relatif: string | null | undefined,
  options: { nomTelechargement?: string; cache?: string } = {},
): Promise<Response> {
  const abs = cheminAbsolu(relatif)
  const stat = abs ? await fs.promises.stat(abs).catch(() => null) : null
  if (!abs || !stat?.isFile()) return new Response('Fichier introuvable', { status: 404 })
  const headers = new Headers({
    'Content-Type': 'image/jpeg',
    'Content-Length': String(stat.size),
    'Cache-Control': options.cache ?? 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  if (options.nomTelechargement) {
    const ascii = options.nomTelechargement.replace(/[^\x20-\x7e]|["\\]/g, '_')
    headers.set(
      'Content-Disposition',
      `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(options.nomTelechargement)}`,
    )
  }
  return new Response(Readable.toWeb(fs.createReadStream(abs)) as ReadableStream, { headers })
}
