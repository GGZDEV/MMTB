import { ajouterALaFile } from '@/lib/galeries/apercus'
import { adminConnecte } from '@/lib/galeries/admin'
import { enregistrerOriginal, ErreurTeleversement, supprimerFichiers } from '@/lib/galeries/stockage'

/**
 * Envoi d'UNE photo HD (réservé à l'admin). Corps de la requête = le fichier JPEG brut.
 * ?seance=<id> et en-tête X-Nom-Fichier (encodé). L'original est écrit tel quel, en flux,
 * et la réponse part tout de suite : l'aperçu se prépare en arrière-plan.
 */
export async function POST(req: Request) {
  const { payload, ok } = await adminConnecte(req)
  if (!ok) return Response.json({ erreur: 'Connexion requise.' }, { status: 401 })

  const seanceId = Number(new URL(req.url).searchParams.get('seance'))
  const nom = decodeURIComponent(req.headers.get('x-nom-fichier') || '').trim().slice(0, 255)
  if (!seanceId || !nom || !req.body) return Response.json({ erreur: 'Requête incomplète.' }, { status: 400 })
  if (!/\.jpe?g$/i.test(nom)) return Response.json({ erreur: 'Seuls les fichiers JPEG sont acceptés.' }, { status: 415 })

  const seance = await payload.findByID({ collection: 'seances-clients', id: seanceId, depth: 0 }).catch(() => null)
  if (!seance) return Response.json({ erreur: 'Galerie introuvable.' }, { status: 404 })

  let fichier
  try {
    fichier = await enregistrerOriginal(seanceId, req.body)
  } catch (e) {
    const statut = e instanceof ErreurTeleversement ? e.statut : 500
    return Response.json({ erreur: e instanceof Error ? e.message : 'Erreur' }, { status: statut })
  }

  // Même fichier déjà envoyé dans cette galerie : on ne le garde pas en double.
  const doublon = await payload.find({
    collection: 'photos-clients',
    where: { and: [{ seance: { equals: seanceId } }, { sha256: { equals: fichier.sha256 } }] },
    limit: 1,
    depth: 0,
  })
  if (doublon.docs[0]) {
    await supprimerFichiers(fichier.relatif)
    return Response.json({ id: doublon.docs[0].id, doublon: true, sha256: fichier.sha256 })
  }

  const photo = await payload.create({
    collection: 'photos-clients',
    data: {
      seance: seanceId,
      nomOriginal: nom,
      sha256: fichier.sha256,
      taille: fichier.taille,
      cheminOriginal: fichier.relatif,
      traitement: 'en_attente',
    },
  })
  ajouterALaFile(payload, photo.id)
  return Response.json({ id: photo.id, sha256: fichier.sha256, taille: fichier.taille }, { status: 201 })
}
