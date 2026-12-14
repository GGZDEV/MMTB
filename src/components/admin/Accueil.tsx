import type { Payload, Where } from 'payload'

import type { SeancesClient } from '@/payload-types'
import { lienGalerie } from '@/lib/galeries/emails'
import { tarifDeLaSeance } from '@/lib/galeries/acces'
import { calculerMontant, formatEuros } from '@/lib/galeries/montant'
import { estAvance } from '@/lib/modeAvance'

import Link from 'next/link'

import { CopierLien } from './CopierLien'

type Props = { payload: Payload; user?: { name?: string | null; modeAvance?: boolean | null } | null }

const JOUR = 86_400_000
const aRemplir = (v: unknown) => typeof v !== 'string' || !v.trim() || /\[[^\]]+\]/.test(v)
const dateFr = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
const dateCourte = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—')
const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`

/** Pastille de statut d'une galerie client. */
const STATUTS: Record<string, { texte: string; classe: string }> = {
  brouillon: { texte: 'Brouillon', classe: 'discret' },
  envoyee: { texte: 'Envoyée', classe: 'contour' },
  validee: { texte: 'À valider', classe: 'accent' },
  payee: { texte: 'Payée', classe: 'vert' },
  expiree: { texte: 'Expirée', classe: 'discret' },
}

/** Les raccourcis du bas du tableau de bord. */
const RACCOURCIS = [
  { titre: 'Changer les photos de l’accueil', texte: 'Directement sur le site', lien: '/?edition' },
  { titre: 'Ajouter une photo à la galerie', texte: 'Page « Galerie » du site', lien: '/admin/collections/photos/create' },
  { titre: 'Annoncer une séance à thème', texte: 'Noël, Pâques… avec bandeau', lien: '/admin/collections/themes' },
  { titre: 'Modifier une prestation', texte: 'Texte, photo, tarif', lien: '/admin/collections/prestations' },
  { titre: 'Ajouter un avis client', texte: 'Affiché sur l’accueil', lien: '/admin/collections/testimonials/create' },
]

/** Petits guides pas à pas pour les tâches les plus courantes. */
const GUIDES: { titre: string; etapes: string[] }[] = [
  {
    titre: 'Envoyer ses photos à une famille',
    etapes: [
      'Cliquez sur « Nouvelle galerie client » (en haut du tableau de bord).',
      'Écrivez le nom et l’e-mail du client, le nombre de photos offertes et le prix d’une photo en plus, puis cliquez sur « Enregistrer » en haut à droite.',
      'Glissez vos photos (JPEG) dans le cadre « Glissez vos JPEG HD ici », en bas de la fiche. Attendez que tout soit envoyé.',
      'Cochez « Offerte » sous les photos comprises dans la séance (autant que prévu).',
      'En haut de la fiche, cliquez sur « Envoyer la galerie au client » : il reçoit le lien par e-mail. Donnez-lui le code PIN (affiché au même endroit) par SMS ou de vive voix.',
      'Quand le client a choisi, vous recevez un e-mail. Après paiement, ouvrez sa galerie et cliquez sur « Paiement reçu → débloquer ».',
    ],
  },
  {
    titre: 'Mettre une photo sur l’accueil',
    etapes: [
      'Menu « Photos de l’accueil » : le site s’ouvre en mode édition, avec « Mes photos » à droite.',
      'Déposez vos nouvelles photos dans le cadre « Déposez vos photos ici » (plusieurs à la fois).',
      'Glissez une photo sur le cadre voulu (ou cliquez sur le cadre, puis sur la photo). Glissez un cadre sur un autre pour les échanger.',
      'Pour choisir ce qui se voit : cliquez sur le cadre, puis « Recadrer ». Faites glisser la photo et réglez le zoom.',
      'C’est enregistré et en ligne tout de suite. Cliquez sur « Terminer » pour quitter.',
    ],
  },
  {
    titre: 'Annoncer les mini-séances de saison',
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

type LigneGalerie = {
  seance: SeancesClient
  nbPhotos: number
  supplements: number
  montant: number
  lien: string | null
}

/** Les 5 galeries à afficher : d'abord celles « À valider », puis les plus récentes. */
async function galeriesRecentes(payload: Payload): Promise<LigneGalerie[]> {
  const trouver = (where: Where, limit: number) =>
    payload.find({ collection: 'seances-clients', where, sort: '-updatedAt', limit, depth: 0 }).then((r) => r.docs)
  const [aValider, autres] = await Promise.all([
    trouver({ statut: { equals: 'validee' } }, 5),
    trouver({ statut: { not_equals: 'validee' } }, 5),
  ])
  const seances = [...aValider, ...autres].slice(0, 5)
  return Promise.all(
    seances.map(async (seance) => {
      const photos = await payload.find({
        collection: 'photos-clients',
        where: { seance: { equals: seance.id } },
        select: { offerte: true, selectionnee: true },
        pagination: false,
        depth: 0,
      })
      const recap = calculerMontant(photos.docs, tarifDeLaSeance(seance))
      return {
        seance,
        nbPhotos: photos.docs.length,
        supplements: recap.supplements,
        montant: recap.montantCentimes,
        lien: seance.statut === 'envoyee' ? lienGalerie(seance) : null,
      }
    }),
  )
}

/** Tableau de bord du back-office : bonjour, à faire, galeries clients, raccourcis, guides. */
export async function Accueil({ payload, user }: Props) {
  const avance = estAvance(user)
  const maintenant = new Date().toISOString()

  const [galeries, demandes, photosAccueil, themes, reglages, accueil, expirentBientot] = await Promise.all([
    galeriesRecentes(payload),
    payload.count({ collection: 'requests', where: { status: { equals: 'new' } } }),
    payload.count({ collection: 'photos', where: { featured: { equals: true } } }),
    payload.find({
      collection: 'themes',
      where: { and: [{ promoStart: { less_than_equal: maintenant } }, { promoEnd: { greater_than_equal: maintenant } }] },
      limit: 3,
      depth: 0,
    }),
    payload.findGlobal({ slug: 'settings', depth: 0 }),
    payload.findGlobal({ slug: 'home', depth: 0 }),
    payload.count({
      collection: 'seances-clients',
      where: {
        and: [
          { statut: { equals: 'envoyee' } },
          { expireLe: { less_than: new Date(new Date(maintenant).getTime() + 7 * JOUR).toISOString() } },
        ],
      },
    }),
  ])

  // « À faire pour finir votre site » : se coche tout seul, disparaît quand tout est fait.
  const etapes = [
    {
      fait: photosAccueil.totalDocs === 6,
      texte: (
        <>
          Cochez <strong>6 photos « Sur l’accueil »</strong> pour une mosaïque complète{' '}
          <span className="mmtb-discret">({photosAccueil.totalDocs} sur 6)</span>
        </>
      ),
      lien: '/admin/collections/photos',
      bouton: 'Choisir les photos',
    },
    {
      fait: !(aRemplir(reglages.firstName) || !reglages.phone || !reglages.email || aRemplir(reglages.city)),
      texte: (
        <>
          Complétez vos <strong>coordonnées</strong> <span className="mmtb-discret">(prénom, téléphone, e-mail, ville)</span>
        </>
      ),
      lien: '/admin/globals/settings',
      bouton: 'Compléter',
    },
    {
      fait: !aRemplir(accueil.aboutLead),
      texte: (
        <>
          Écrivez le texte <strong>« À propos »</strong> de l’accueil
        </>
      ),
      lien: '/admin/globals/home',
      bouton: 'Écrire',
    },
  ]
  const faites = etapes.filter((e) => e.fait).length

  const prenom = user?.name && user.name !== 'Admin' ? user.name : !aRemplir(reglages.firstName) ? reglages.firstName : ''

  return (
    <div className="mmtb-accueil">
      {/* En mode simple, on cache la liste technique de Payload sous ce tableau de bord. */}
      {!avance && <style>{'.dashboard > :not(.mmtb-accueil){display:none !important}'}</style>}

      <header className="mmtb-accueil__entete">
        <div>
          <h1>Bonjour{prenom ? ` ${prenom}` : ''} !</h1>
          <p>Tout ce que vous enregistrez est visible sur le site immédiatement.</p>
        </div>
        <Link prefetch={false} href="/admin/collections/seances-clients/create" className="mmtb-bouton">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nouvelle galerie client
        </Link>
      </header>

      {(demandes.totalDocs > 0 || expirentBientot.totalDocs > 0 || themes.docs.length > 0) && (
        <div className="mmtb-alertes">
          {demandes.totalDocs > 0 && (
            <Link prefetch={false} href="/admin/collections/requests?where[status][equals]=new" className="mmtb-alerte mmtb-alerte--important">
              ✉ {pluriel(demandes.totalDocs, 'nouvelle demande', 'nouvelles demandes')} de contact <span>Lire →</span>
            </Link>
          )}
          {expirentBientot.totalDocs > 0 && (
            <Link prefetch={false} href="/admin/collections/seances-clients?where[statut][equals]=envoyee" className="mmtb-alerte">
              ⏳ {pluriel(expirentBientot.totalDocs, 'galerie client expire', 'galeries clients expirent')} dans moins d’une semaine{' '}
              <span>Voir →</span>
            </Link>
          )}
          {themes.docs.map((t) => (
            <Link prefetch={false} key={t.id} href={`/admin/collections/themes/${t.id}`} className="mmtb-alerte">
              ✦ En ce moment sur le site : {t.title} (annoncée jusqu’au {dateFr(t.promoEnd as string)}) <span>Modifier →</span>
            </Link>
          ))}
        </div>
      )}

      {faites < etapes.length && (
        <section className="mmtb-carte mmtb-afaire">
          <div className="mmtb-afaire__tete">
            <h2>À faire pour finir votre site</h2>
            <span className="mmtb-discret">
              {faites} sur {etapes.length} terminé{faites > 1 ? 's' : ''}
            </span>
          </div>
          <div className="mmtb-progression" aria-hidden="true">
            <div style={{ width: `${Math.max(4, (faites / etapes.length) * 100)}%` }} />
          </div>
          <ul>
            {etapes.map((e) => (
              <li key={e.lien} className={e.fait ? 'mmtb-afaire__item mmtb-afaire__item--fait' : 'mmtb-afaire__item'}>
                <span className="mmtb-afaire__rond" aria-hidden="true">
                  {e.fait ? '✓' : ''}
                </span>
                <span className="mmtb-afaire__texte">
                  {e.fait && <span className="mmtb-cache">Terminé : </span>}
                  {e.texte}
                </span>
                {!e.fait && (
                  <Link prefetch={false} href={e.lien} className="mmtb-lien-action mmtb-lien-action--accent">
                    {e.bouton} →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mmtb-section">
        <div className="mmtb-section__tete">
          <h2>Galeries clients</h2>
          <Link prefetch={false} href="/admin/collections/seances-clients" className="mmtb-lien-action mmtb-lien-action--accent">
            Tout voir →
          </Link>
        </div>
        {galeries.length ? (
          <div className="mmtb-carte mmtb-tableau">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Photos</th>
                  <th>Sélection</th>
                  <th>Statut</th>
                  <th>Expire le</th>
                  <th>
                    <span className="mmtb-cache">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {galeries.map(({ seance, nbPhotos, supplements, montant, lien }) => {
                  const statut = STATUTS[seance.statut] ?? STATUTS.brouillon
                  const fiche = `/admin/collections/seances-clients/${seance.id}`
                  const choisie = seance.statut === 'validee' || seance.statut === 'payee'
                  return (
                    <tr key={seance.id}>
                      <td>
                        <Link prefetch={false} href={fiche} className="mmtb-tableau__nom">
                          {seance.nomClient}
                        </Link>
                        <div className="mmtb-discret">Créée le {dateCourte(seance.createdAt)}</div>
                      </td>
                      <td>
                        {nbPhotos} <span className="mmtb-discret">· {seance.photosOffertes} offertes</span>
                      </td>
                      <td>
                        {choisie ? (
                          <>
                            {pluriel(supplements, 'photo', 'photos')} · <strong>{formatEuros(montant)}</strong>
                          </>
                        ) : (
                          <span className="mmtb-discret">Pas encore</span>
                        )}
                      </td>
                      <td>
                        <span className={`mmtb-statut mmtb-statut--${statut.classe}`}>{statut.texte}</span>
                      </td>
                      <td>{dateCourte(seance.expireLe)}</td>
                      <td className="mmtb-tableau__action">
                        {seance.statut === 'validee' ? (
                          <Link prefetch={false} href={fiche} className="mmtb-lien-action mmtb-lien-action--accent">
                            Voir la sélection
                          </Link>
                        ) : lien ? (
                          <CopierLien lien={lien} />
                        ) : (
                          <Link prefetch={false} href={fiche} className="mmtb-lien-action">
                            {seance.statut === 'brouillon' ? 'Terminer' : 'Ouvrir'}
                          </Link>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mmtb-carte mmtb-vide">
            Aucune galerie client pour l’instant. Cliquez sur « Nouvelle galerie client » pour envoyer les photos d’une séance.
          </div>
        )}
      </section>

      <section className="mmtb-section">
        <h2>Raccourcis</h2>
        <div className="mmtb-raccourcis">
          {RACCOURCIS.map((r) => (
            <Link prefetch={false} key={r.lien} href={r.lien} className="mmtb-carte mmtb-raccourci">
              <strong>{r.titre}</strong>
              <span>{r.texte}</span>
            </Link>
          ))}
        </div>
      </section>

      <details className="mmtb-carte mmtb-aide">
        <summary>Besoin d’aide ? Les guides pas à pas</summary>
        <div className="mmtb-aide__guides">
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
        <p className="mmtb-discret">
          Astuce : sous chaque case à remplir, une petite phrase grise explique à quoi elle sert.
        </p>
      </details>

      {avance && (
        <p className="mmtb-discret">
          Mode avancé activé : réglages techniques visibles (adresse des pages, référencement, Cal, statistiques,
          comptes). La liste complète est ci-dessous.
        </p>
      )}
    </div>
  )
}
