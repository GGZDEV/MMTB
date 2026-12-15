import fs from 'fs'
import path from 'path'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { cheminAbsolu, dossierGaleries, dossierSeance } from './stockage'

/**
 * Génération en tâche de fond des aperçus filigranés (~1100 px) et miniatures (~400 px).
 * L'original n'est que LU. Une seule photo à la fois pour ménager la mémoire du serveur.
 * La miniature est tirée de l'aperçu : elle porte donc aussi le filigrane.
 */

const TAILLE_APERCU = 1100
/** Photos offertes ou payées : affichage sans filigrane, plus grand. */
const TAILLE_PROPRE = 1600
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

  const reglages = await reglagesFiligrane(payload, seanceId)
  const meta = await sharp(original, { failOn: 'none' }).metadata()
  const apercu = await creerApercu(original, reglages)
  const cheminApercu = path.join(dossier, 'apercus', `${base}.jpg`)
  const cheminMiniature = path.join(dossier, 'miniatures', `${base}.jpg`)
  await fs.promises.writeFile(cheminApercu, apercu)
  await sharp(apercu)
    .resize(TAILLE_MINIATURE, TAILLE_MINIATURE, { fit: 'inside' })
    .jpeg({ quality: 75, mozjpeg: true })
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

/* ------------------------------------------------------------------ */
/* Versions « propres » (sans filigrane) des photos offertes ou payées */
/* ------------------------------------------------------------------ */

/**
 * Chemin relatif de la version sans filigrane d'une photo (préparée à la première demande).
 * À n'appeler QUE pour une photo téléchargeable (offerte, ou choisie et payée).
 */
export async function versionPropre(
  photo: { cheminOriginal?: string | null },
  variante: 'apercu' | 'miniature',
): Promise<string | null> {
  const original = cheminAbsolu(photo.cheminOriginal)
  if (!original) return null
  const dossier = path.join(path.dirname(path.dirname(original)), 'propres')
  const cible = path.join(dossier, `${path.basename(original, '.jpg')}-${variante}.jpg`)
  const relatif = path.relative(dossierGaleries(), cible)
  if (await fs.promises.stat(cible).then((s) => s.isFile()).catch(() => false)) return relatif

  // Une seule préparation à la fois par fichier (plusieurs onglets peuvent la demander ensemble).
  let enCours = preparations.get(cible)
  if (!enCours) {
    enCours = (async () => {
      await fs.promises.mkdir(dossier, { recursive: true })
      const taille = variante === 'apercu' ? TAILLE_PROPRE : TAILLE_MINIATURE
      const temp = `${cible}.${process.pid}.tmp`
      await sharp(original, { failOn: 'none' })
        .rotate()
        .resize(taille, taille, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: variante === 'apercu' ? 85 : 78, mozjpeg: true })
        .toFile(temp)
      await fs.promises.rename(temp, cible)
    })().finally(() => preparations.delete(cible))
    preparations.set(cible, enCours)
  }
  await enCours
  return relatif
}

const preparations = new Map<string, Promise<void>>()

/** Supprime les versions propres d'une photo (photo supprimée). */
export async function supprimerVersionsPropres(cheminOriginal: string | null | undefined): Promise<void> {
  const original = cheminAbsolu(cheminOriginal)
  if (!original) return
  const dossier = path.join(path.dirname(path.dirname(original)), 'propres')
  const base = path.basename(original, '.jpg')
  await Promise.all(
    ['apercu', 'miniature'].map((v) => fs.promises.rm(path.join(dossier, `${base}-${v}.jpg`), { force: true })),
  )
}

/* ------------------------------------------------------------------ */
/* Filigrane                                                           */
/* ------------------------------------------------------------------ */

export type Force = 'leger' | 'normal' | 'fort'

export type ReglagesFiligrane = {
  texte: string
  /** Ex. « Aperçu – Famille Martin » ; vide = pas de mention du client. */
  mentionClient: string
  force: Force
  /** Chemin d'un logo PNG à placer au centre ; null = grand texte au centre. */
  logo: string | null
}

const OPACITES: Record<Force, { mosaique: number; centre: number }> = {
  leger: { mosaique: 0.2, centre: 0.3 },
  normal: { mosaique: 0.3, centre: 0.45 },
  fort: { mosaique: 0.42, centre: 0.6 },
}

/** Lit les réglages « Mes coordonnées › Filigrane » (les variables d'environnement restent des valeurs de secours). */
export async function reglagesFiligrane(payload: Payload, seanceId: number): Promise<ReglagesFiligrane> {
  const [s, seance] = await Promise.all([
    payload.findGlobal({ slug: 'settings', depth: 1 }).catch(() => null),
    payload.findByID({ collection: 'seances-clients', id: seanceId, depth: 0 }).catch(() => null),
  ])
  const force: Force = (['leger', 'normal', 'fort'] as const).includes(s?.filigraneForce as Force)
    ? (s!.filigraneForce as Force)
    : 'normal'
  const texte =
    s?.filigraneTexte?.trim() || process.env.GALERIES_FILIGRANE_TEXTE || 'Montre moi ta bouille !'
  const nom = seance?.nomClient?.trim()
  const mentionClient = s?.filigraneNomClient !== false && nom ? `Aperçu – ${nom}` : ''

  let logo: string | null = null
  if (process.env.GALERIES_FILIGRANE_LOGO) logo = path.resolve(process.env.GALERIES_FILIGRANE_LOGO)
  else if (s?.filigraneLogo !== false) {
    const media = s?.logo && typeof s.logo === 'object' ? s.logo : null
    const dossierMedia = payload.collections.media?.config.upload?.staticDir || 'media'
    const candidat = media?.filename ? path.resolve(dossierMedia, media.filename) : null
    logo = candidat && fs.existsSync(candidat) ? candidat : path.resolve('public/logo.png')
    if (!fs.existsSync(logo)) logo = null
  }
  return { texte, mentionClient, force, logo }
}

const REGLAGES_PAR_DEFAUT: ReglagesFiligrane = {
  texte: 'Montre moi ta bouille !',
  mentionClient: '',
  force: 'normal',
  logo: null,
}

/**
 * Aperçu volontairement réduit (~1100 px, qualité moyenne) avec filigrane incrusté dans les pixels :
 * assez pour choisir à l'écran, trop petit pour un tirage, même si quelqu'un efface le filigrane.
 * Les métadonnées ne sont pas copiées.
 */
export async function creerApercu(
  original: string | Buffer,
  reglages: ReglagesFiligrane = REGLAGES_PAR_DEFAUT,
): Promise<Buffer> {
  const { data, info } = await sharp(original, { failOn: 'none' })
    .rotate() // applique l'orientation EXIF
    .resize(TAILLE_APERCU, TAILLE_APERCU, { fit: 'inside', withoutEnlargement: true })
    .toBuffer({ resolveWithObject: true })
  const filigrane = await svgFiligrane(info.width, info.height, reglages)
  return sharp(data)
    .composite([{ input: filigrane, top: 0, left: 0 }])
    .jpeg({ quality: 72, mozjpeg: true })
    .toBuffer()
}

const logos = new Map<string, string>()

async function logoBase64(chemin: string): Promise<string | null> {
  if (!logos.has(chemin)) {
    const buf = await sharp(chemin).resize(800, 800, { fit: 'inside', withoutEnlargement: true }).png().toBuffer().catch(() => null)
    if (!buf) return null
    logos.set(chemin, buf.toString('base64'))
  }
  return logos.get(chemin)!
}

const hasard = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * Filigrane difficile à effacer par une IA :
 * - une mosaïque de textes dont la position, l'angle et la taille changent un peu à chaque fois
 *   (pas de motif régulier identique d'une photo à l'autre, donc impossible à « deviner ») ;
 * - une ligne sur deux porte le nom du client ;
 * - un logo (ou un grand texte) bien visible au centre, là où se trouve en général le sujet ;
 * - en force « fort », un fin quadrillage qui traverse toute la photo.
 */
async function svgFiligrane(largeur: number, hauteur: number, r: ReglagesFiligrane): Promise<Buffer> {
  const op = OPACITES[r.force]
  const cote = Math.max(largeur, hauteur)
  const petit = Math.min(largeur, hauteur)
  const taille = Math.round(cote / 30)
  const contour = Math.max(1, taille / 28)
  const lignes = [echapper(r.texte), r.mentionClient ? echapper(r.mentionClient) : echapper(r.texte)]

  // Grille de textes horizontaux, tournée d'un bloc (≈ -30°) : couverture régulière de toute la photo,
  // mais chaque texte bouge un peu (position, angle, taille, opacité).
  const elements: string[] = []
  const mosaique: string[] = []
  const pasY = taille * 3
  const longueur = Math.max(...lignes.map((l) => l.length))
  const pasX = taille * longueur * 0.62 + taille * 2
  let rang = 0
  for (let y = -cote; y < cote * 2; y += pasY, rang++) {
    const texte = lignes[rang % 2]
    const decalage = (rang % 2) * pasX * 0.5
    for (let x = -cote + decalage; x < cote * 2; x += pasX) {
      const t = Math.round(taille * hasard(0.88, 1.12))
      const px = Math.round(x + hasard(-0.08, 0.08) * pasX)
      const py = Math.round(y + hasard(-0.12, 0.12) * pasY)
      const angle = hasard(-6, 6).toFixed(1)
      const o = (op.mosaique * hasard(0.85, 1.15)).toFixed(3)
      mosaique.push(
        `<text x="${px}" y="${py}" font-size="${t}" fill-opacity="${o}" stroke-opacity="${(Number(o) / 2).toFixed(3)}" transform="rotate(${angle} ${px} ${py})">${texte}</text>`,
      )
    }
  }
  elements.push(
    `<g transform="rotate(${(-30 + hasard(-4, 4)).toFixed(1)} ${largeur / 2} ${hauteur / 2})">${mosaique.join('')}</g>`,
  )

  // Quadrillage fin (force « fort ») : touche toute la surface, très pénible à reconstruire.
  if (r.force === 'fort') {
    const pas = Math.round(cote / 14)
    const angle = hasard(20, 40)
    const traits: string[] = []
    for (let d = -cote * 2; d < cote * 2; d += pas) {
      traits.push(`<line x1="${d}" y1="${-cote}" x2="${d}" y2="${cote * 2}"/>`)
    }
    elements.push(
      `<g stroke="#ffffff" stroke-opacity="${(op.mosaique * 0.6).toFixed(3)}" stroke-width="${Math.max(1, cote / 900)}" transform="rotate(${angle.toFixed(1)} ${largeur / 2} ${hauteur / 2})">${traits.join('')}</g>`,
      `<g stroke="#ffffff" stroke-opacity="${(op.mosaique * 0.6).toFixed(3)}" stroke-width="${Math.max(1, cote / 900)}" transform="rotate(${(angle - 90).toFixed(1)} ${largeur / 2} ${hauteur / 2})">${traits.join('')}</g>`,
    )
  }

  // Centre : logo (avec une ombre pour rester visible sur fond clair) ou grand texte.
  const logo = r.logo ? await logoBase64(r.logo) : null
  const cx = largeur / 2 + hasard(-0.04, 0.04) * largeur
  const cy = hauteur / 2 + hasard(-0.04, 0.04) * hauteur
  if (logo) {
    const l = Math.round(petit * 0.5)
    elements.push(
      `<image href="data:image/png;base64,${logo}" x="${Math.round(cx - l / 2)}" y="${Math.round(cy - l / 2)}" width="${l}" height="${l}" ` +
        `opacity="${op.centre}" filter="url(#ombre)" preserveAspectRatio="xMidYMid meet"/>`,
    )
  } else {
    const t = Math.round(petit / 9)
    elements.push(
      `<text x="${Math.round(cx)}" y="${Math.round(cy)}" font-size="${t}" text-anchor="middle" fill-opacity="${op.centre}" stroke-opacity="${op.centre / 2}" ` +
        `transform="rotate(-20 ${Math.round(cx)} ${Math.round(cy)})">${echapper(r.texte)}</text>`,
    )
  }
  if (r.mentionClient) {
    const t = Math.round(petit / 22)
    elements.push(
      `<text x="${Math.round(cx)}" y="${Math.round(cy + petit * 0.33)}" font-size="${t}" text-anchor="middle" fill-opacity="${op.centre}" stroke-opacity="${op.centre / 2}">${echapper(r.mentionClient)}</text>`,
    )
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}">
  <defs><filter id="ombre" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="0" stdDeviation="${Math.max(2, cote / 300)}" flood-color="#000" flood-opacity="0.6"/></filter></defs>
  <g font-family="DejaVu Sans, Arial, sans-serif" font-weight="bold" fill="#ffffff" stroke="#000000" stroke-width="${contour}">
  ${elements.join('\n  ')}
  </g>
</svg>`
  return Buffer.from(svg)
}

function echapper(s: string): string {
  return s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)
}
