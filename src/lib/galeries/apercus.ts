import fs from 'fs'
import path from 'path'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { cheminAbsolu, dossierGaleries, dossierSeance } from './stockage'

/**
 * Génération en tâche de fond des aperçus filigranés (~1600 px) et miniatures (~400 px).
 * L'original n'est que LU. Une seule photo à la fois pour ménager la mémoire du serveur.
 * La miniature est tirée de l'aperçu : elle porte donc aussi le filigrane.
 */

const TAILLE_APERCU = 1600
const TAILLE_MINIATURE = 400

sharp.cache(false)

type File = { ids: number[]; enCours: boolean; payload?: Payload }
const g = globalThis as unknown as { __fileApercus?: File }
const file: File = (g.__fileApercus ??= { ids: [], enCours: false })

export function ajouterALaFile(payload: Payload, ...ids: number[]): void {
  file.payload = payload
  for (const id of ids) if (!file.ids.includes(id)) file.ids.push(id)
  void traiter()
}

/** Au démarrage : reprend les photos restées « en préparation » (serveur redémarré pendant un envoi). */
export async function reprendreEnAttente(payload: Payload): Promise<void> {
  const res = await payload.find({
    collection: 'photos-clients',
    where: { traitement: { equals: 'en_attente' } },
    limit: 0,
    depth: 0,
    select: {},
  })
  ajouterALaFile(payload, ...res.docs.map((d) => d.id))
}

async function traiter(): Promise<void> {
  if (file.enCours) return
  file.enCours = true
  try {
    while (file.ids.length && file.payload) {
      const id = file.ids.shift()!
      await traiterPhoto(file.payload, id).catch(async (e) => {
        file.payload!.logger.error({ err: e }, `Aperçu impossible pour la photo client ${id}`)
        await file
          .payload!.update({
            collection: 'photos-clients',
            id,
            data: { traitement: 'erreur', erreurTraitement: String(e?.message ?? e).slice(0, 300) },
          })
          .catch(() => {})
      })
    }
  } finally {
    file.enCours = false
  }
}

async function traiterPhoto(payload: Payload, id: number): Promise<void> {
  const photo = await payload.findByID({ collection: 'photos-clients', id, depth: 0 }).catch(() => null)
  if (!photo) return
  const original = cheminAbsolu(photo.cheminOriginal)
  if (!original) throw new Error('Original introuvable')
  const seanceId = typeof photo.seance === 'object' ? photo.seance.id : photo.seance
  const base = path.basename(original, '.jpg')
  const dossier = dossierSeance(seanceId)
  await fs.promises.mkdir(path.join(dossier, 'apercus'), { recursive: true })
  await fs.promises.mkdir(path.join(dossier, 'miniatures'), { recursive: true })

  const meta = await sharp(original, { failOn: 'none' }).metadata()
  const apercu = await creerApercu(original)
  const cheminApercu = path.join(dossier, 'apercus', `${base}.jpg`)
  const cheminMiniature = path.join(dossier, 'miniatures', `${base}.jpg`)
  await fs.promises.writeFile(cheminApercu, apercu)
  await sharp(apercu)
    .resize(TAILLE_MINIATURE, TAILLE_MINIATURE, { fit: 'inside' })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(cheminMiniature)

  // Dimensions affichées : en tenant compte de l'orientation EXIF.
  const tourne = (meta.orientation ?? 1) >= 5
  await payload.update({
    collection: 'photos-clients',
    id,
    data: {
      traitement: 'pret',
      erreurTraitement: null,
      largeur: tourne ? meta.height : meta.width,
      hauteur: tourne ? meta.width : meta.height,
      cheminApercu: path.relative(dossierGaleries(), cheminApercu),
      cheminMiniature: path.relative(dossierGaleries(), cheminMiniature),
    },
  })
}

/** Aperçu ~1600 px, filigrane incrusté dans les pixels. Les métadonnées ne sont pas copiées. */
export async function creerApercu(original: string | Buffer): Promise<Buffer> {
  const { data, info } = await sharp(original, { failOn: 'none' })
    .rotate() // applique l'orientation EXIF
    .resize(TAILLE_APERCU, TAILLE_APERCU, { fit: 'inside', withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true })
  const filigrane = await svgFiligrane(info.width, info.height)
  return sharp(data)
    .composite([{ input: filigrane, top: 0, left: 0 }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer()
}

let logoCache: { chemin: string; base64: string; l: number; h: number } | null = null

/** Mosaïque diagonale semi-transparente : texte (GALERIES_FILIGRANE_TEXTE) ou logo PNG (GALERIES_FILIGRANE_LOGO). */
async function svgFiligrane(largeur: number, hauteur: number): Promise<Buffer> {
  const opacite = Math.min(1, Math.max(0.05, Number(process.env.GALERIES_FILIGRANE_OPACITE || 0.3)))
  const logo = process.env.GALERIES_FILIGRANE_LOGO
  const cote = Math.max(largeur, hauteur)
  let motif: string
  let pasX: number
  let pasY: number

  if (logo) {
    if (logoCache?.chemin !== logo) {
      const l = Math.round(cote / 5)
      const buf = await sharp(path.resolve(logo)).resize(l, l, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
      logoCache = { chemin: logo, base64: buf.data.toString('base64'), l: buf.info.width, h: buf.info.height }
    }
    const echelle = cote / 5 / Math.max(logoCache.l, logoCache.h)
    const l = Math.round(logoCache.l * echelle)
    const h = Math.round(logoCache.h * echelle)
    pasX = Math.round(l * 1.6)
    pasY = Math.round(h * 1.6)
    motif = `<image href="data:image/png;base64,${logoCache.base64}" x="0" y="0" width="${l}" height="${h}" opacity="${opacite}"/>`
  } else {
    const texte = echapper(process.env.GALERIES_FILIGRANE_TEXTE || 'Montre moi ta bouille !')
    const taille = Math.round(cote / 28)
    pasX = Math.round(taille * texte.length * 0.62 + taille * 2)
    pasY = Math.round(taille * 4)
    motif =
      `<text x="0" y="${taille}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${taille}" font-weight="bold" ` +
      `fill="#ffffff" fill-opacity="${opacite}" stroke="#000000" stroke-opacity="${opacite / 2}" stroke-width="${Math.max(1, taille / 30)}">${texte}</text>`
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}">
  <defs><pattern id="m" width="${pasX}" height="${pasY}" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">${motif}</pattern></defs>
  <rect x="${-cote}" y="${-cote}" width="${cote * 3}" height="${cote * 3}" fill="url(#m)"/>
</svg>`
  return Buffer.from(svg)
}

function echapper(s: string): string {
  return s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)
}
