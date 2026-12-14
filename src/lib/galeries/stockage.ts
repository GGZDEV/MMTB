import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { Readable, Transform } from 'stream'
import { pipeline } from 'stream/promises'

/**
 * Stockage des fichiers des galeries clients, HORS du dossier public.
 * Organisation : <GALERIES_DIR>/<id séance>/{originaux,apercus,miniatures}/<id aléatoire>.jpg
 * Les originaux sont écrits octet pour octet, sans aucune transformation.
 */

export function dossierGaleries(): string {
  return path.resolve(process.env.GALERIES_DIR || './data/galeries')
}

export function dossierSeance(seanceId: number | string): string {
  return path.join(dossierGaleries(), String(Number(seanceId)))
}

/** Chemin absolu à partir d'un chemin relatif stocké en base (refuse toute sortie du dossier). */
export function cheminAbsolu(relatif: string | null | undefined): string | null {
  if (!relatif) return null
  const racine = dossierGaleries()
  const abs = path.resolve(racine, relatif)
  return abs.startsWith(racine + path.sep) ? abs : null
}

export function tailleMaxOctets(): number {
  return Number(process.env.GALERIES_TAILLE_MAX_MO || 100) * 1024 * 1024
}

export class ErreurTeleversement extends Error {
  constructor(
    message: string,
    public statut = 400,
  ) {
    super(message)
  }
}

/**
 * Enregistre un flux tel quel sur le disque en calculant son SHA-256 au passage.
 * Écrit d'abord dans un fichier temporaire, puis le renomme (jamais de fichier à moitié écrit).
 */
export async function enregistrerOriginal(
  seanceId: number | string,
  flux: ReadableStream<Uint8Array> | Readable,
): Promise<{ relatif: string; sha256: string; taille: number }> {
  const nom = `${crypto.randomBytes(16).toString('hex')}.jpg`
  const dossier = path.join(dossierSeance(seanceId), 'originaux')
  await fs.promises.mkdir(dossier, { recursive: true })
  const final = path.join(dossier, nom)
  const temporaire = `${final}.partiel`

  const hash = crypto.createHash('sha256')
  let taille = 0
  let debut = Buffer.alloc(0)
  const max = tailleMaxOctets()
  const controle = new Transform({
    transform(morceau: Buffer, _enc, suite) {
      taille += morceau.length
      if (taille > max) return suite(new ErreurTeleversement('Fichier trop lourd.', 413))
      if (debut.length < 3) debut = Buffer.concat([debut, morceau]).subarray(0, 3)
      hash.update(morceau)
      suite(null, morceau)
    },
  })
  const source = flux instanceof Readable ? flux : Readable.fromWeb(flux as never)
  try {
    await pipeline(source, controle, fs.createWriteStream(temporaire, { flags: 'wx' }))
    // Un JPEG commence toujours par FF D8 FF.
    if (debut[0] !== 0xff || debut[1] !== 0xd8 || debut[2] !== 0xff) {
      throw new ErreurTeleversement('Ce fichier n’est pas un JPEG.', 415)
    }
    await fs.promises.rename(temporaire, final)
  } catch (e) {
    await fs.promises.rm(temporaire, { force: true })
    throw e
  }
  return { relatif: path.relative(dossierGaleries(), final), sha256: hash.digest('hex'), taille }
}

export async function supprimerFichiers(...relatifs: (string | null | undefined)[]): Promise<void> {
  await Promise.all(
    relatifs.map((r) => {
      const abs = cheminAbsolu(r)
      return abs ? fs.promises.rm(abs, { force: true }) : undefined
    }),
  )
}

export async function supprimerDossierSeance(seanceId: number | string): Promise<void> {
  await fs.promises.rm(dossierSeance(seanceId), { recursive: true, force: true })
}
