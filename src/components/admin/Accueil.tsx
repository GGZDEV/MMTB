import type { Payload } from 'payload'

import { estAvance } from '@/lib/modeAvance'

type Props = { payload: Payload; user?: { name?: string | null; modeAvance?: boolean | null } | null }

type Tache = { texte: string; lien: string; bouton: string; important?: boolean }

const JOUR = 86_400_000
const aRemplir = (v: unknown) => typeof v !== 'string' || !v.trim() || /\[[^\]]+\]/.test(v)
const dateFr = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`

/** Les raccourcis « Que voulez-vous faire ? ». */
const ACTIONS = [
  {
    titre: 'Créer une galerie client',
    texte: 'Envoyer les photos d’une séance à une famille pour qu’elle choisisse.',
    lien: '/admin/collections/seances-clients/create',
  },
  {
    titre: 'Ajouter une photo au site',
    texte: 'Dans la galerie du site, et éventuellement sur l’accueil.',
    lien: '/admin/collections/photos/create',
  },
  {
    titre: 'Annoncer une séance à thème',
    texte: 'Noël, Pâques, forêt… avec un bandeau qui s’affiche aux bonnes dates.',
    lien: '/admin/collections/themes',
  },
  {
    titre: 'Modifier une prestation',
    texte: 'Texte, photo, tarif « à partir de », ce qui est inclus.',
    lien: '/admin/collections/prestations',
  },
  {
    titre: 'Modifier la page d’accueil',
    texte: 'Grand titre, photos du haut, « À propos », texte du contact.',
    lien: '/admin/globals/home',
  },
  {
    titre: 'Ajouter un avis client',
    texte: 'Un gentil message reçu ? Il s’affichera sur l’accueil.',
    lien: '/admin/collections/testimonials/create',
  },
  {
    titre: 'Questions fréquentes',
    texte: 'Ajouter ou modifier une question et sa réponse.',
    lien: '/admin/globals/faq',
  },
  {
    titre: 'Mes coordonnées',
    texte: 'Téléphone, e-mail, adresse, Instagram, couleur du site.',
    lien: '/admin/globals/settings',
  },
]

/** Petits guides pas à pas pour les tâches les plus courantes. */
const GUIDES: { titre: string; etapes: string[] }[] = [
  {
    titre: 'Envoyer ses photos à une famille (galerie client)',
    etapes: [
      'Cliquez sur « Créer une galerie client ».',
      'Écrivez le nom et l’e-mail du client, le nombre de photos offertes et le prix d’une photo en plus, puis cliquez sur « Enregistrer » en haut à droite.',
      'Glissez vos photos (JPEG) dans le cadre « Glissez vos JPEG HD ici », en bas de la fiche. Attendez que tout soit envoyé.',
      'Cochez « Offerte » sous les photos comprises dans la séance (autant que prévu).',
      'En haut de la fiche, cliquez sur « Envoyer la galerie au client » : il reçoit le lien par e-mail. Donnez-lui le code PIN (affiché au même endroit) par SMS ou de vive voix.',
      'Quand le client a choisi, vous recevez un e-mail. Après paiement, ouvrez sa galerie et cliquez sur « Paiement reçu → débloquer ».',
    ],
  },
  {
    titre: 'Mettre une photo sur la page d’accueil',
    etapes: [
      'Menu « Photos du site », puis cliquez sur la photo (ou « Ajouter » pour une nouvelle).',
      'Cochez « Sur l’accueil ». L’accueil en montre 6 : décochez-en une autre si besoin.',
      'Si la photo est en hauteur (portrait), cochez aussi « Format haut sur l’accueil ».',
      'Cliquez sur « Enregistrer ». C’est en ligne tout de suite.',
    ],
  },
  {
    titre: 'Annoncer les mini-séances de Noël (ou une autre saison)',
    etapes: [
      'Menu « Séances à thème », puis cliquez sur la séance (ou « Ajouter »).',
      'Onglet « Mise en avant » : choisissez la date de début et la date de fin de l’annonce.',
      'Remplissez le texte du bandeau, les dates des séances et le tarif.',
      'Enregistrez. Le bandeau apparaît tout seul à la date de début et disparaît après la date de fin.',
    ],
  },
  {
    titre: 'Changer un tarif ou un texte',
    etapes: [
      'Ouvrez la fiche concernée (une prestation, la page d’accueil…).',
      'Cliquez dans le texte et modifiez-le. Les textes entre [CROCHETS] sont à remplacer.',
      'Cliquez sur « Enregistrer » en haut à droite, puis sur la petite icône ↗ juste à côté pour voir le résultat sur le site.',
    ],
  },
  {
    titre: 'Je me suis trompée !',
    etapes: [
      'Tant que vous n’avez pas cliqué sur « Enregistrer », rien n’a changé sur le site : quittez simplement la page.',
      'Une fiche supprimée ne peut pas être récupérée : pour masquer un avis, décochez plutôt « Afficher sur le site ».',
      'En cas de doute, demandez avant de supprimer quoi que ce soit.',
    ],
  },
]

/** Accueil du back-office : bonjour, choses à faire, raccourcis et guides. */
export async function Accueil({ payload, user }: Props) {
  const avance = estAvance(user)
  const maintenant = new Date()
  const dansUneSemaine = new Date(maintenant.getTime() + 7 * JOUR).toISOString()

  const [demandes, aDebloquer, brouillons, expirentBientot, photosAccueil, themes, reglages, accueil] = await Promise.all([
    payload.count({ collection: 'requests', where: { status: { equals: 'new' } } }),
    payload.count({ collection: 'seances-clients', where: { statut: { equals: 'validee' } } }),
    payload.count({ collection: 'seances-clients', where: { statut: { equals: 'brouillon' } } }),
    payload.count({
      collection: 'seances-clients',
      where: { and: [{ statut: { equals: 'envoyee' } }, { expireLe: { less_than: dansUneSemaine } }] },
    }),
    payload.count({ collection: 'photos', where: { featured: { equals: true } } }),
    payload.find({
      collection: 'themes',
      where: {
        and: [{ promoStart: { less_than_equal: maintenant.toISOString() } }, { promoEnd: { greater_than_equal: maintenant.toISOString() } }],
      },
      limit: 3,
      depth: 0,
    }),
    payload.findGlobal({ slug: 'settings', depth: 0 }),
    payload.findGlobal({ slug: 'home', depth: 0 }),
  ])

  const taches: Tache[] = []
  if (aDebloquer.totalDocs)
    taches.push({
      texte: `${pluriel(aDebloquer.totalDocs, 'client a', 'clients ont')} validé sa sélection : après paiement, ouvrez la galerie et cliquez sur « Paiement reçu → débloquer ».`,
      lien: '/admin/collections/seances-clients?where[statut][equals]=validee',
      bouton: 'Voir',
      important: true,
    })
  if (demandes.totalDocs)
    taches.push({
      texte: `${pluriel(demandes.totalDocs, 'nouvelle demande', 'nouvelles demandes')} de contact.`,
      lien: '/admin/collections/requests?where[status][equals]=new',
      bouton: 'Lire',
      important: true,
    })
  if (expirentBientot.totalDocs)
    taches.push({
      texte: `${pluriel(expirentBientot.totalDocs, 'galerie client expire', 'galeries clients expirent')} dans moins d’une semaine (ou a déjà expiré).`,
      lien: '/admin/collections/seances-clients?where[statut][equals]=envoyee',
      bouton: 'Voir',
    })
  if (brouillons.totalDocs)
    taches.push({
      texte: `${pluriel(brouillons.totalDocs, 'galerie client n’a', 'galeries clients n’ont')} pas encore été envoyée(s) au client.`,
      lien: '/admin/collections/seances-clients?where[statut][equals]=brouillon',
      bouton: 'Voir',
    })
  if (photosAccueil.totalDocs !== 6)
    taches.push({
      texte: `${pluriel(photosAccueil.totalDocs, 'photo est cochée', 'photos sont cochées')} « Sur l’accueil » : il en faut 6 pour une mosaïque complète.`,
      lien: '/admin/collections/photos',
      bouton: 'Corriger',
    })
  if (aRemplir(reglages.firstName) || !reglages.phone || !reglages.email || aRemplir(reglages.city))
    taches.push({
      texte: 'Vos coordonnées ne sont pas complètes (prénom, téléphone, e-mail ou ville).',
      lien: '/admin/globals/settings',
      bouton: 'Compléter',
    })
  if (aRemplir(accueil.aboutLead))
    taches.push({ texte: 'Le texte « À propos » de l’accueil est encore à écrire.', lien: '/admin/globals/home', bouton: 'Écrire' })

  const prenom = user?.name && user.name !== 'Admin' ? user.name : !aRemplir(reglages.firstName) ? reglages.firstName : ''

  return (
    <div className="mmtb-accueil">
      {/* En mode simple, on cache la liste technique de Payload sous cet accueil. */}
      {!avance && <style>{'.dashboard > :not(.mmtb-accueil){display:none !important}'}</style>}

      <h1 className="mmtb-accueil__titre">Bonjour{prenom ? ` ${prenom}` : ''} !</h1>
      <p className="mmtb-accueil__intro">
        Ici, vous gérez le site et les galeries de vos clients. Tout ce que vous enregistrez est visible sur le site
        immédiatement.{' '}
        <a href="/" target="_blank" rel="noopener noreferrer">
          Voir le site ↗
        </a>
      </p>

      <section className="mmtb-accueil__bloc">
        <h2>À faire</h2>
        {taches.length ? (
          <ul className="mmtb-taches">
            {taches.map((t) => (
              <li key={t.texte} className={t.important ? 'mmtb-taches__item mmtb-taches__item--important' : 'mmtb-taches__item'}>
                <span>{t.texte}</span>
                <a href={t.lien} className="btn btn--style-secondary btn--size-small">
                  {t.bouton}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mmtb-accueil__ok">Rien d’urgent. Tout est à jour ✓</p>
        )}
        {themes.docs.length > 0 && (
          <p className="mmtb-accueil__info">
            En ce moment sur le site :{' '}
            {themes.docs.map((t, i) => (
              <span key={t.id}>
                {i > 0 && ', '}
                <a href={`/admin/collections/themes/${t.id}`}>{t.title}</a> (annoncée jusqu’au {dateFr(t.promoEnd as string)})
              </span>
            ))}
            .
          </p>
        )}
      </section>

      <section className="mmtb-accueil__bloc">
        <h2>Que voulez-vous faire ?</h2>
        <div className="mmtb-actions">
          {ACTIONS.map((a) => (
            <a key={a.lien} href={a.lien} className="mmtb-action">
              <strong>{a.titre}</strong>
              <span>{a.texte}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="mmtb-accueil__bloc">
        <h2>Comment faire… ?</h2>
        <div className="mmtb-guides">
          {GUIDES.map((g) => (
            <details key={g.titre} className="mmtb-guide">
              <summary>{g.titre}</summary>
              <ol>
                {g.etapes.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ol>
            </details>
          ))}
        </div>
        <p className="mmtb-accueil__info">
          Astuce : sous chaque case à remplir, une petite phrase grise explique à quoi elle sert. Le menu complet s’ouvre
          avec le bouton ☰ en haut à gauche.
        </p>
      </section>

      {avance && (
        <p className="mmtb-accueil__info">
          Mode avancé activé : réglages techniques visibles (adresse des pages, référencement, Cal, statistiques,
          comptes). La liste complète est ci-dessous.
        </p>
      )}
    </div>
  )
}
