# Contexte du projet — Montre moi ta bouille !

Ce fichier résume tout ce qui a été décidé lors de la création du site, pour reprendre le travail sur n'importe quel poste. Le fonctionnement technique et le déploiement sont dans `README.md`.

## Le projet

- Site vitrine + back-office d'un studio photo **grossesse, naissance, bébé, enfant** (aussi bain de lait, smash the cake, séances à thème saisonnières).
- Nom : **Montre moi ta bouille !** — domaine prévu : **montremoitabouille.com** (pas encore acheté/configuré).
- Le contenu sera administré surtout par **la compagne du propriétaire, qui ne code pas** → tout doit rester modifiable depuis le back-office (`/admin`), avec des libellés et aides en français simple.
- Site **uniquement en français**, **uniquement en thème sombre** (celui de la maquette).

## Maquette de référence

- Design (canvas claude.ai) : https://claude.ai/code/artifact/ab709a4d-7667-440c-8cdc-985ff7e01ee8 — artboards « Accueil — Desktop » (1440) et « Accueil — Mobile » (390).
- **Depuis MMTB-12 (27/12/2026), le site public s'écarte volontairement de la maquette** (voir « Règles de style » plus bas).
- Couleurs : fond `#16110E`, fond alterné `#1E1713`, surfaces `#2A1F19`, texte `#FBF4EA` / `#FFFFFF`, texte secondaire `#F0E6DA` / `#E2D5C6`, accent par défaut `#E8B48A` (variantes proposées : `#D9A0A0`, `#C9B27C`, `#B8C4A8`).
- Polices : **Instrument Serif** (titres) + **Manrope** (texte), dans `src/lib/polices.ts`. Grandstander + Andika essayées puis **refusées** par le propriétaire (28/12/2026) : ne pas changer les polices sans lui montrer avant.
- Les cadres photo vides affichent une étiquette `[PHOTO : …]` sur un fond teinté ; les infos inconnues sont écrites `[ENTRE CROCHETS]` (tarifs, prénom, ville, délais…). Le propriétaire les remplira lui-même dans le back-office.

## Règles de style du site public (MMTB-12)

- Une seule mise en couleur dans un titre : la fin du grand titre de l'accueil (`<Title accent>`).
- Pas de sur-titre au-dessus des titres, pas de numéros décoratifs, pas de tiret long « — » dans les textes affichés.
- Arrondis réservés aux boutons et aux arches des grandes photos ; cartes, photos et champs à angles droits.
- Menu sur ordinateur = une phrase qui continue le nom du studio (« Montre moi ta bouille ! Tes prestations, … et réservons ! »).
- « Comment se passe une séance » = deux photos de la galerie + récit (`photosRecit`), pas d'étapes en colonnes.
- Image de partage par défaut : `public/partage.png`, remplaçable dans *Mes coordonnées › Référencement*.

## Choix techniques (et pourquoi)

- **Next.js 16 + Payload CMS 3** dans un seul projet : techno répandue et maintenable, back-office généré automatiquement et utilisable sans code.
- **SQLite** (`@payloadcms/db-sqlite`) : un seul fichier, simple à sauvegarder, suffisant pour un site vitrine. Migrations dans `src/migrations/` appliquées au démarrage en production (`prodMigrations`).
- **CSS simple** avec variables (`src/app/(frontend)/styles.css`), pas de Tailwind. `--accent` vient des réglages du back-office.
- Pages rendues à la demande (`dynamic = 'force-dynamic'`) : toute modification du back-office est visible immédiatement.
- Hébergement : **serveur à la maison** du propriétaire (le même qui héberge déjà son instance **Cal**), exposé via **Nginx Proxy Manager + Cloudflare**. Node + PM2. Pas de Docker. Passage sur un VPS (OVH ~6,50 €/mois) seulement si besoin plus tard. Voir `README.md`.

## Réponses du propriétaire aux questions de cadrage

- Pages : accueil + une page par prestation + galerie complète + séances à thème (liste et une page par thème) + pages légales + FAQ. « À propos » et « Contact » restent des **ancres** sur l'accueil. Liens du menu : vraie page si elle existe, sinon ancre.
- Bandeau saisonnier : **affichage automatique selon des dates de début/fin** saisies dans le back-office.
- Nouvelles prestations : pas prévues tout de suite, mais **doit rester possible sans code** (fait : collection `prestations`).
- Galerie : même nombre de photos que la maquette sur l'accueil (6, cochées « Sur l'accueil »), galerie complète qui grandit avec les ajouts, **ordre manuel**, **agrandissement plein écran**. Le propriétaire pensait que le filtre pouvait rester « visuel » : il a été rendu **fonctionnel** (à confirmer avec lui).
- Images : optimisées (WebP/AVIF) ✔, **protégées** (clic droit/glisser désactivés ✔ ; filigrane ✘ pas fait sur le site public, ✔ sur les galeries clients).
- Galeries clients (MMTB-2, décembre 2026) : **faites dans le site** (voir README « Galeries clients »). Décisions : la photographe **coche elle-même les X photos offertes** (téléchargeables tout de suite) ; le client choisit des **suppléments** parmi les autres, dans **une seule galerie**. **Tarif dégressif** réglé par séance dans l'admin (« 1 photo offerte toutes les N », 5 par défaut, 0 = prix fixe) ; page client refaite d'après la maquette « Galerie client – refonte » (14/12/2026) : 2 colonnes + encadré « Votre commande » collant, barre en bas sur mobile. Lien et PIN **chiffrés** (clé dérivée de `PAYLOAD_SECRET`) pour qu'aucune galerie ne fuite. Gabarit séparé `(galerie-client)` **sans statistiques** (le lien est secret). Mémoire Docker passée à 1 Go.
- Contact : le propriétaire utilise **Cal auto-hébergé**. Il voulait soit intégrer Cal, soit envoyer le formulaire par API. Champs voulus : nom, prénom, téléphone, e-mail, lieu, « comment avez-vous connu le studio », consentement RGPD (+ type de séance, date/terme, message). Message de confirmation après envoi : oui. Anti-spam : « on passe par Cal » (un piège à robots invisible a quand même été ajouté).
- Contact / réservation (décision du 22/10/2026) : le propriétaire a **déjà un formulaire de réservation dans Cal** qui envoie e-mails et SMS → on **intègre Cal directement dans le bloc contact** (réglage « Affichage sur le site » = intégré, par défaut). Pas d'autres e-mails à envoyer depuis le site pour l'instant. Le formulaire du site reste disponible en secours (si pas de lien Cal, ou mode « bouton »).
- Pas d'envoi des infos par API vers Cal : l'API de Cal crée des réservations (il faut un créneau), pas des demandes de contact → l'intégration directe est plus simple et plus fiable.
- **Pas de paiement en ligne** (décision du 22/10/2026). Cartes cadeaux : sur demande via Cal / contact.
- Menu mobile : **menu déroulant** ✔. En-tête collant : oui ✔. Couleur d'accent : **configurable** ✔. Flux Instagram : oui ✔ (nécessite un jeton). Avis clients : oui ✔ (saisis à la main). Animations : **sobres** ✔.
- SEO : « tout doit être optimisé » ✔. Statistiques : oui ✔ (Umami/Plausible, sans cookies).
- Textes légaux (mentions, CGV) : **pas encore rédigés** → modèles à trous fournis.
- Accessibilité : pas d'exigence formulée ; bonnes pratiques appliquées (labels, contrastes, navigation clavier, lien d'évitement).

## Ce qui est fait

- Accueil fidèle à la maquette, desktop et mobile (vérifié en captures d'écran).
- Pages : `/prestations`, `/prestations/[slug]`, `/seances-a-theme`, `/seances-a-theme/[slug]`, `/galerie`, `/faq`, `/[slug]` (pages simples : mentions légales, CGV, confidentialité), 404.
- Back-office en français : Galeries clients, Demandes de contact, Photos du site, Prestations, Séances à thème, Avis clients, Bibliothèque d'images, Pages légales, Comptes ; contenus uniques Page d'accueil, Questions fréquentes, Mes coordonnées (coordonnées, couleur, logo ; en mode avancé : Cal, SEO, statistiques).
- Formulaire : validation, enregistrement dans « Demandes de contact », e-mail de notification (si SMTP configuré), transfert JSON optionnel (`CONTACT_WEBHOOK_URL`). Testé.
- Cal : intégré dans le bloc contact (par défaut) ou bouton qui ouvre Cal par-dessus le site, au choix dans *Mes coordonnées › Réservation (Cal)* (mode avancé). Thème sombre + couleur d'accent du site. **Non testé avec la vraie instance** (seulement vérifié que le script Cal se charge depuis la bonne adresse).
- SEO : métadonnées par page (plugin SEO de Payload), Open Graph, sitemap, robots, données structurées (ProfessionalService, Service, FAQPage, fil d'Ariane).
- **Logo** (rond, blanc semi-transparent, fourni le 22/10/2026) : en-tête (avec le nom à côté), pied de page, icônes d'onglet/téléphone, données structurées. Remplaçable dans *Mes coordonnées › Apparence*.
- **Back-office v2 (MMTB-3, 14/12/2026)** : design de la maquette « Admin – refonte » (couleurs chaudes et polices du site), menu à icônes toujours ouvert sur ordinateur, tableau de bord (À faire avec progression, tableau des galeries clients, raccourcis, guides pas à pas), aides sous chaque champ. **Mode simple par défaut** (réglages techniques masqués) et **mode avancé par compte** (lien en bas du menu) pour le propriétaire. Voir README « Back-office : mode simple et mode avancé ».
- **Mode édition des photos de l’accueil (MMTB-4, 14/12/2026)** : la propriétaire n’aimait pas ajouter les photos fiche par fiche → sur le site lui-même (`/?edition`, comptes connectés), tiroir « Mes photos » avec **dépôt de plusieurs photos**, **glisser-déposer** sur les cadres (ou clic cadre → photo), échange de deux cadres, **recadrage** (position + zoom, enregistré par emplacement dans *Page d’accueil* › `cadrages`). Les anciennes fiches du back-office restent utilisables. Voir README.
- `npm run tester` : script de test en une commande (voir plus bas).
- `npm run seed` : contenu de démonstration + 12 photos factices générées. Build de production OK.

## Ce qui reste à faire

1. **Mise en ligne** sur le serveur maison (Nginx Proxy Manager + Cloudflare) + achat du domaine — procédure dans `README.md`. Mettre en place les **sauvegardes hors de la maison**.
2. **Cal** : basculé le 15/12/2026 sur l'instance dédiée `https://cal-mmtb.ggz.ovh` (API v2 `https://api-cal-mmtb.ggz.ovh`, serveur `/opt/cal-mmtb` sur CT113), événement `mmtb/seance-photos-noel`, thème sombre aux couleurs du site. L'ancienne instance `https://cal.ggz.ovh` reste en service pour les réservations déjà prises. Le site n'utilise que le widget (pas d'appel API, aucun secret côté site).
   **Choix de la séance avant l'agenda (MMTB-9, 15/12/2026)** : champ « Réservation en ligne (Cal) » (mode avancé, colonne de droite) sur chaque prestation / séance à thème ; rempli = la séance est proposée en « 1. Quelle séance ? » puis son agenda s'affiche. Aucun rempli = ancien fonctionnement (« Lien de l'événement » des réglages). Création automatique des événements dans Cal : **non faite** (l'ancienne instance n'avait pas d'API ; la nouvelle a une API v2 → possible plus tard, avec une clé d'API côté site).
3. **Instagram** : créer un jeton (compte pro/créateur) ; il expire tous les 60 jours → prévoir un renouvellement automatique.
4. **Filigrane** sur les photos du site public (non fait ; fait pour les galeries clients, renforcé MMTB-10 : aperçus 1100 px, filigrane irrégulier + nom du client + logo, réglable dans *Mes coordonnées › Filigrane* ; photos offertes/payées affichées sans filigrane).
5. **Avis Google** (actuellement avis saisis à la main).
6. **Galeries clients** : faites. À régler en production : SMTP (`SMTP_*`) et `PHOTOGRAPHE_EMAIL` dans `compose.yaml` ; sauvegarder le volume `galeries`.
7. Remplacer tous les `[ENTRE CROCHETS]`, les photos factices et rédiger mentions légales / CGV.

## Pour tester (demande du propriétaire)

**À chaque modification**, le propriétaire veut pouvoir tester sans se prendre la tête : fusionner dans `main`, puis lui rappeler la commande :

```bash
npm run tester            # dans le dossier du projet : met à jour, installe, prépare .env + démo, lance le site
npm run tester -- --reset # repartir d'un contenu de démo neuf
```

Si une modification demande une action en plus (nouveau réglage à remplir dans l'admin, etc.), le dire clairement avec le chemin dans l'admin.

## Mise en route sur un nouveau poste

```bash
git clone https://github.com/GGZDEV/mmtb.git && cd mmtb
npm install
cp .env.example .env     # remplir PAYLOAD_SECRET ; SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD pour un compte de test
npm run seed             # contenu de démo
npm run dev              # http://localhost:3000 et /admin
```

## Conventions

- Textes visibles, libellés du back-office et commentaires de code **en français**, simples.
- Tout contenu éditable passe par Payload (pas de texte en dur sauf valeurs par défaut).
- Après modification d'une collection : `npm run generate:types` puis `npm run payload migrate:create <nom>` et committer la migration.
- Ne jamais committer `.env`, `data/` ni `media/`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
