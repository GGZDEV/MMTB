import * as archiverModule from 'archiver'
import { PassThrough, Readable } from 'stream'

import { controlerAcces, peutTelecharger, photosDeLaSeance } from '@/lib/galeries/acces'
import { trop } from '@/lib/galeries/limite'
import { cheminAbsolu } from '@/lib/galeries/stockage'

// archiver est un module CommonJS : selon l'outil, la fonction est l'export par défaut ou le module lui-même.
type CreerArchive = (format: 'zip', options: archiverModule.ArchiverOptions) => archiverModule.Archiver
const archiver = ((archiverModule as unknown as { default?: CreerArchive }).default ?? archiverModule) as unknown as CreerArchive

/** ZIP de toutes les photos téléchargeables, sans compression (« store »), envoyé au fil de l'eau. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const refus = trop(req, 'telechargement')
  if (refus) return refus
  const { token } = await params
  const acces = await controlerAcces(req, token)
  if (acces instanceof Response) return acces
  const { payload, seance } = acces

  // ?quoi=offertes | ajoutees (sinon : tout ce qui est téléchargeable)
  const quoi = new URL(req.url).searchParams.get('quoi')
  const photos = (await photosDeLaSeance(payload, seance.id))
    .filter((p) => peutTelecharger(seance, p))
    .filter((p) => (quoi === 'offertes' ? p.offerte : quoi === 'ajoutees' ? !p.offerte : true))
  if (!photos.length) return new Response('Aucune photo téléchargeable pour le moment.', { status: 403 })

  const zip = archiver('zip', { store: true, forceZip64: photos.length > 0 && photos.reduce((s, p) => s + (p.taille ?? 0), 0) > 3.5e9 })
  const sortie = new PassThrough()
  zip.on('error', (e: Error) => sortie.destroy(e))
  zip.pipe(sortie)
  const noms = new Set<string>()
  for (const p of photos) {
    const abs = cheminAbsolu(p.cheminOriginal)
    if (!abs) continue
    let nom = p.nomOriginal
    for (let i = 2; noms.has(nom.toLowerCase()); i++) nom = p.nomOriginal.replace(/(\.[^.]+)?$/, ` (${i})$1`)
    noms.add(nom.toLowerCase())
    zip.file(abs, { name: nom })
  }
  void zip.finalize()

  const nomZip = `photos-${seance.nomClient}`.normalize('NFD').replace(/[^\w-]+/g, '-').toLowerCase()
  return new Response(Readable.toWeb(sortie) as ReadableStream, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${nomZip}.zip"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  })
}
