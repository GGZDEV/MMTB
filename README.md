# Montre moi ta bouille !

Site du studio photo (grossesse, naissance, bébé, enfant), avec son back-office.

- **Site** : Next.js 16 (React 19), CSS simple dans `src/app/(frontend)/styles.css`.
- **Back-office** : [Payload CMS 3](https://payloadcms.com), intégré au même projet, en français, à l’adresse `/admin`.
- **Base de données** : SQLite (un seul fichier, facile à sauvegarder).
- **Images** : envoyées dans le back-office, redimensionnées automatiquement (WebP/AVIF).

## Tester la dernière version (le plus simple)

```bash
npm run tester            # met le code à jour, installe, prépare .env et la démo, lance le site
npm run tester -- --reset # idem en repartant d'un contenu de démonstration tout neuf
```

Ensuite : site sur http://localhost:3000, back-office sur http://localhost:3000/admin (compte affiché dans le terminal). Ctrl+C pour arrêter.
Sur un poste neuf, il faut juste avoir cloné le dépôt une fois : `git clone https://github.com/GGZDEV/mmtb.git && cd mmtb && npm run tester`.

## Voir ses modifications sur le téléphone (réseau de la maison)

```bash
npm run dev:reseau
```

Le terminal affiche l'adresse à ouvrir sur le téléphone ou un autre ordinateur (ex. `http://192.168.1.42:3000`, et `/admin` pour le back-office). Chaque modification du code s'affiche en une ou deux secondes, sans build ni mise en ligne. Utilisez cette adresse aussi sur le poste lui-même (pas `localhost`). Si le téléphone n'affiche rien, autorisez Node.js / le port 3000 dans le pare-feu du poste. Si l'adresse trouvée n'est pas la bonne : `DEV_IP=192.168.1.42 npm run dev:reseau`.

## Démarrer en local (détail)

```bash
npm install
cp .env.example .env      # puis remplir PAYLOAD_SECRET (et SEED_ADMIN_* pour le compte de test)
npm run seed              # contenu de démonstration (⚠ efface les prestations, thèmes, galerie, avis et pages)
npm run dev               # http://localhost:3000 — back-office : http://localhost:3000/admin
```

## Organisation du code

| Dossier | Contenu |
| --- | --- |
| `src/collections/` | Les types de contenu du back-office : prestations, séances à thème, galerie, avis, pages légales, images, demandes de contact, galeries clients, comptes |
| `src/globals/` | Contenus uniques : page d’accueil, FAQ, réglages du site |
| `src/app/(frontend)/` | Les pages du site public |
| `src/components/` | Les blocs réutilisables (en-tête, galerie, formulaire…) |
| `src/lib/` | Lecture des données, SEO, constantes |
| `src/migrations/` | Évolutions de la base de données |
| `src/seed/` | Contenu de démonstration |

### Ajouter un champ ou un type de contenu

1. Modifier le fichier dans `src/collections/` ou `src/globals/`.
2. `npm run generate:types` (met à jour les types TypeScript).
3. `npm run payload migrate:create nom-du-changement` (crée la migration de la base).
4. Committer la migration : elle s’applique toute seule au démarrage en production.

## Back-office : mode simple et mode avancé

Le back-office est pensé pour une personne qui ne connaît pas les sites web :

- **Design** (maquette « Admin – refonte », décembre 2026) : couleurs chaudes et polices du site (Manrope + Instrument Serif), boutons principaux en pilule couleur d'accent. Couleurs dans `src/app/(payload)/custom.scss` (les nuances de Payload y sont remplacées), polices dans `src/components/admin/Theme.tsx`.
- **Tableau de bord** (`/admin`, `src/components/admin/Accueil.tsx`) : bouton « Nouvelle galerie client », alertes (nouvelles demandes, galeries qui expirent, séance à thème en cours), carte **À faire pour finir votre site** avec progression (6 photos sur l'accueil, coordonnées, « À propos » ; disparaît quand tout est fait), tableau des **5 dernières galeries clients** (celles « À valider » d'abord ; photos, sélection, montant, statut, « Copier le lien »), raccourcis et guides pas à pas.
- **Menu de gauche avec icônes** (`src/components/admin/Menu.tsx` + `MenuLiens.tsx`), qui remplace la liste de Payload : pastille sur « Galeries clients » (sélections à valider), « Demandes de contact » seulement s'il y en a, « Voir le site », bascule de mode. Il reste ouvert sur ordinateur (Payload le replie sous 1440 px : `MenuOuvert.tsx`), et se replie derrière ☰ sur téléphone. Pour ajouter une entrée : tableau `liens` de `MenuLiens.tsx`.
- **Mode simple** (par défaut) : les réglages techniques sont masqués — adresse des pages, bloc « Référencement Google », onglets Cal / Référencement / Statistiques des réglages, bloc « Paiement » des galeries clients, onglet API, comptes, liste technique de l'accueil.
- **Mode avancé** : lien « Mode avancé (technique) » en bas du menu (ajoute aussi Bibliothèque d'images, Pages légales et Comptes au menu) (ou case *Comptes › Mode avancé*). Réglage **par compte** : chacun garde le sien. Ce n'est qu'un affichage, pas une sécurité. Pour cacher un nouveau champ en mode simple : `admin: { condition: siAvance }` (`src/lib/modeAvance.ts`).
- Aussi : logo du studio, libellés Payload simplifiés (« Ajouter », « Enregistrer »), dates en jj/mm/aaaa, éditeur de texte réduit à l'essentiel avec barre d'outils visible, icône d'aperçu ↗ qui ouvre la page sur le site.

## Fonctionnement côté métier

- **Prestations** : ajoutées / réordonnées (glisser-déposer) dans le back-office. Chacune a sa page `/prestations/<adresse>` et apparaît dans les filtres de la galerie et le formulaire.
- **Séances à thème** : chaque thème a des dates « début / fin de mise en avant ». Pendant cette période, le **bandeau en haut du site** et le **bloc « En ce moment »** de l’accueil s’affichent automatiquement. Hors période, rien n’apparaît.
- **Photos de l’accueil — mode édition** (`/?edition`, menu admin « Photos de l’accueil », réservé aux comptes connectés ; un bouton « ✎ Modifier les photos » apparaît aussi en bas à gauche de l’accueil quand on est connecté) : le site s’affiche avec un tiroir « Mes photos ». On y **dépose plusieurs photos d’un coup** (elles vont dans la Bibliothèque d’images, description = nom du fichier), puis on **glisse une photo sur un cadre** (ou clic sur le cadre puis sur la photo), on **glisse un cadre sur un autre** pour échanger, et **« Recadrer »** permet de déplacer la photo dans son cadre et de zoomer. Cadres concernés : mosaïque du haut, cartes Prestations et Séances à thème, bandeau saisonnier, les 6 photos de la galerie de l’accueil, portrait « À propos ». Les cadrages sont enregistrés par emplacement dans *Page d’accueil* (champ caché `cadrages`) ; l’API est `src/app/(payload)/api/edition-photos/route.ts`, l’interface `src/components/edition/Edition.tsx`.
- **Galerie** : chaque photo est rattachée à une prestation (ou à un thème → filtre « Saisonnier »). Cochez « Sur l’accueil » pour les 6 photos de la page d’accueil ; l’ordre se règle par glisser-déposer.
- **Réservation / contact (Cal)** : dans *Mes coordonnées › Réservation (Cal)* (mode avancé), renseignez l’adresse de votre Cal et le lien de l’événement (ou `forms/…` pour un formulaire de routage Cal). Deux affichages au choix :
  - **Formulaire Cal intégré** (par défaut) : le formulaire de réservation de Cal s’affiche directement dans le bloc contact de l’accueil, aux couleurs du site. C’est Cal qui gère les e-mails / SMS de confirmation.
  - **Formulaire du site + bouton Cal** : le formulaire du site reste affiché, et un bouton ouvre Cal par-dessus la page.
  - Instance du studio : `https://cal-mmtb.ggz.ovh` (instance dédiée MMTB, API v2 `https://api-cal-mmtb.ggz.ovh`, 15/12/2026), lien `mmtb/seance-photos-noel` (« Mini-séance de Noël »). La migration `20261215_130000_cal_mmtb_instance` remplace l’ancienne adresse `https://cal.ggz.ovh` (qui reste en service pour les réservations déjà prises). Le site n’appelle pas l’API : le widget Cal affiche lui-même les créneaux libres / déjà pris, aucun identifiant n’est donc présent côté site ni navigateur.
  - Apparence : thème sombre, vue « mois », couleurs du site envoyées à Cal (`--cal-brand` = couleur d’accent, `--cal-brand-emphasis` pour le survol, fonds bruns des cartes, aucun fond clair). Pour changer d’événement, il suffit de modifier « Lien de l’événement ».
  - Si le lien de l’événement est vide, c’est le formulaire du site qui s’affiche.
- **Formulaire du site** (quand Cal n’est pas intégré) : mêmes questions que l’événement Cal (prénom, nom, e-mail, téléphone, nombre de photos offertes, « Qui vient à la séance ? »).  chaque demande est enregistrée dans *Réservations › Demandes de contact* et envoyée par e-mail (si le SMTP est configuré). Elle peut aussi être transmise en JSON à une autre adresse (`CONTACT_WEBHOOK_URL`).
- **Couleur d’accent** : *Mes coordonnées › Apparence* (4 teintes de la maquette).
- **Logo** : *Mes coordonnées › Apparence › Logo* (PNG carré, fond transparent, en clair). Sans logo choisi, c’est `public/logo.png` qui s’affiche. Les icônes d’onglet / téléphone sont `src/app/icon.png` et `src/app/apple-icon.png`.
- **Statistiques** : *Mes coordonnées › Statistiques* (mode avancé) (Umami ou Plausible, sans cookies → pas de bandeau).
- **Instagram** : renseignez `INSTAGRAM_ACCESS_TOKEN` (compte pro ou créateur) pour afficher les 6 dernières publications.
- **Protection des photos** : clic droit et glisser-déposer désactivés sur les images (protection légère : une capture d’écran reste possible).

## Mise en ligne avec Docker (https://mmtb.ggz.ovh)

Le site est publié par **Deployer** (projet `montre-moi-ta-bouille`) sur le serveur Applications, à partir de la recette du dépôt :

- `Dockerfile` : construit le site (Node 22, serveur Next « standalone » : image légère, seuls les modules utilisés) ; `docker/entrypoint.sh` prépare la clé secrète puis lance `node server.js`.
- `compose.yaml` : un seul service, port **192.168.1.236:3310**, redémarrage automatique, mémoire limitée à 1 Go (préparation des aperçus des galeries clients), journaux limités (3 × 10 Mo).
- `deploy/application.json` : recette Deployer (adresse de vérification, texte attendu, adresse interne pour le domaine).

**Données conservées** entre les mises à jour, dans deux volumes Docker nommés :

| Volume (projet `application-montre-moi-ta-bouille`) | Dans le conteneur | Contenu |
| --- | --- | --- |
| `donnees` | `/app/data` | base SQLite `payload.db` + clé secrète `.payload-secret` |
| `photos` | `/app/media` | photos envoyées depuis l’admin |
| `galeries` | `/app/galeries` | galeries clients : originaux HD, aperçus filigranés, miniatures |

**Clé secrète (`PAYLOAD_SECRET`)** : elle n’est jamais dans Git. Au premier démarrage, le script d’entrée la génère au hasard et l’enregistre dans `/app/data/.payload-secret` (volume `donnees`) ; elle est relue aux démarrages suivants, donc les sessions de l’admin restent valides après une mise à jour. Pour imposer une autre clé, définir `PAYLOAD_SECRET` dans l’environnement du conteneur. Les réglages facultatifs (SMTP, Instagram, webhook) s’ajoutent dans `environment` de `compose.yaml` en référence à des variables du serveur (ex. `SMTP_PASS: ${MMTB_SMTP_PASS:-}`), jamais en clair.

Au premier lancement, la base est vide (migrations appliquées automatiquement) : ouvrir `https://mmtb.ggz.ovh/admin` pour **créer le compte administrateur**. Sauvegarder les trois volumes (ex. `docker run --rm -v application-montre-moi-ta-bouille_donnees:/d -v $PWD:/b alpine tar czf /b/donnees.tgz -C /d .`).

## Galeries clients (privées)

Galerie privée par séance (page client d’après la maquette « Galerie client – refonte ») : le client ouvre un lien unique (`/galerie/<lien secret>`), saisit un code PIN (facultatif), télécharge ses photos **offertes**, ajoute des photos **en supplément** (payantes, avec tarif dégressif : ex. 1 photo sur 5 offerte, jauge et offre « Toute la galerie ») et valide. Après paiement (hors site), vous débloquez : il télécharge tout, à l’unité ou en ZIP.

### Configuration (`.env` ou `environment` de `compose.yaml`)

| Variable | Rôle | Par défaut |
| --- | --- | --- |
| `GALERIES_DIR` | dossier des fichiers, **hors du dossier public** — à sauvegarder | `./data/galeries` (Docker : `/app/galeries`) |
| `GALERIES_TAILLE_MAX_MO` | taille maximale d’une photo | `100` |
| `GALERIES_FILIGRANE_TEXTE` | texte du filigrane si rien n’est saisi dans l’admin | `Montre moi ta bouille !` |
| `GALERIES_FILIGRANE_LOGO` | chemin d’un logo PNG à forcer au centre (sinon logo de *Apparence*) | — |
| `GALERIES_PURGE_JOURS` | jours après l’expiration avant suppression des fichiers | `90` |
| `PHOTOGRAPHE_EMAIL` | reçoit « sélection validée » | e-mail de notification de *Mes coordonnées* |
| `SMTP_*` | envoi des e-mails (sans SMTP : écrits dans les journaux) | — |

⚠ Les liens et PIN sont **chiffrés avec `PAYLOAD_SECRET`** : si cette clé change, tous les liens de galerie existants cessent de fonctionner (régénérez-les depuis l’admin).

### Créer une première galerie

1. Admin › **Galeries clients** › *Créer* : nom et e-mail du client, nombre de photos offertes (5), prix d’une photo en plus (15 €), **tarif dégressif** « 1 photo offerte toutes les… » (5 ; 0 = prix fixe), PIN oui/non, expiration (60 jours). **Sauvegarder** : le lien et le PIN sont créés.
2. Glissez les JPEG HD dans la zone « Photos de la séance » (envoi 3 par 3, barre de progression). Les aperçus filigranés se préparent ensuite tout seuls.
3. Cochez **« Offerte »** sous les photos comprises dans la séance.
4. **Envoyer la galerie au client** : il reçoit le lien par e-mail (jamais le PIN). Transmettez le PIN par SMS (bouton *Copier*).
5. Quand il valide, vous recevez un e-mail avec le montant. Après paiement : **Paiement reçu → débloquer** (il est prévenu par e-mail).

Autres boutons : *Rouvrir la sélection*, *Prolonger de 30 jours*, *Régénérer le lien / le PIN* (l’ancien cesse aussitôt de fonctionner), *Copier la liste pour Lightroom* (Bibliothèque › filtre Texte › Nom de fichier › Contient).

### Garanties

- **Originaux intacts** : écrits octet pour octet (aucune recompression, métadonnées conservées), empreinte SHA-256 enregistrée ; le téléchargement renvoie le fichier brut, le ZIP est « sans compression ». Le traitement d’images du site (`media`, `next/image`) ne les touche jamais.
- **Aperçus des photos non payées** (~1100 px, qualité moyenne) et **miniatures** (~400 px) : filigrane incrusté dans les pixels côté serveur, métadonnées retirées. Volontairement petits : même si quelqu’un efface le filigrane avec une IA, la photo reste trop petite pour un tirage.
- **Filigrane** (réglable dans *Mes coordonnées › Filigrane* : texte, force léger/normal/fort, nom du client, logo) : mosaïque de textes dont la position, l’angle et la taille varient à chaque photo (pas de motif régulier à « deviner »), une ligne sur deux « Aperçu – <nom du client> », logo du studio au centre avec une ombre ; en force « fort », un fin quadrillage en plus. S’applique aux photos déposées après le changement.
- **Photos offertes ou payées** : affichées **sans filigrane** dans la galerie (version propre ~1600 px préparée à la première demande, dans `<séance>/propres/`), en plus du téléchargement HD.
- **Accès** : lien de 32 octets aléatoires (stocké chiffré + empreinte), PIN à 6 chiffres comparé en temps constant, session par cookie `HttpOnly` + `Secure` + `SameSite` limitée à la galerie ; tous les fichiers (même les miniatures) passent par une route qui vérifie lien, PIN, expiration et droit au téléchargement.
- **Robots et fuites** : `noindex` (balise + en-tête `X-Robots-Tag`), `Referrer-Policy: no-referrer`, `/galerie/` exclu de `robots.txt` et du sitemap, aucune statistique ni script tiers sur ces pages.
- **Limitation** par IP (pages, PIN, fichiers, téléchargements) + 30 essais de PIN par heure et par galerie.
- **Expiration** : page « Galerie expirée ». Chaque jour, les galeries dépassées passent « Expirée » et leurs fichiers sont supprimés `GALERIES_PURGE_JOURS` jours plus tard (la fiche reste).
- Derrière Cloudflare : 1 photo par requête (limite de 100 Mo par requête respectée).

## Mise en ligne sans Docker (ancienne procédure, Node + PM2)

Le site tourne avec Node.js. Hébergement actuel : **le serveur à la maison** (le même que Cal), exposé via **Nginx Proxy Manager + Cloudflare**. Passage sur un VPS (ex. OVH, ~6,50 €/mois) seulement si besoin plus tard : la procédure est la même, il suffit de copier la base et le dossier `media/`.

### 1. Première installation

```bash
# Sur le serveur (Ubuntu/Debian), en tant qu’utilisateur non root
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm install -g pm2
git clone https://github.com/GGZDEV/mmtb.git ~/montremoitabouille && cd ~/montremoitabouille
sudo mkdir -p /var/lib/montremoitabouille && sudo chown $USER /var/lib/montremoitabouille
cp .env.example .env && nano .env
#   DATABASE_URL=file:/var/lib/montremoitabouille/payload.db
#   PAYLOAD_SECRET=<longue chaîne aléatoire>
#   NEXT_PUBLIC_SERVER_URL=https://montremoitabouille.com
#   SMTP_* : facultatif (inutile si les réservations passent par Cal)
npm ci && npm run build
pm2 start npm --name bouille -- start && pm2 save && pm2 startup
```

Le site écoute sur le port **3000**. Au premier démarrage, la base est créée automatiquement (migrations). Ouvrez ensuite `https://montremoitabouille.com/admin` : la première visite propose de **créer le compte administrateur**.

### 2. Nom de domaine et HTTPS (Nginx Proxy Manager + Cloudflare)

1. Ajoutez le domaine `montremoitabouille.com` dans Cloudflare (DNS gérés par Cloudflare, nuage orange activé).
2. Dans Nginx Proxy Manager, créez un *Proxy Host* : domaines `montremoitabouille.com` et `www.montremoitabouille.com` → `http://<ip-du-serveur>:3000`. Activez *Websockets Support* et le certificat SSL (Let’s Encrypt ou certificat d’origine Cloudflare).
3. Dans l’onglet *Advanced* du Proxy Host, autorisez l’envoi de photos HD : `client_max_body_size 50M;`
4. Côté Cloudflare, mode SSL/TLS **Full (strict)**.

Conseil : si des ports de la box sont ouverts pour ça, un **Cloudflare Tunnel** (`cloudflared`) permet de les refermer et de cacher l’adresse IP de la maison.

### 3. Mettre à jour le site

```bash
cd ~/montremoitabouille && git pull && npm ci && npm run build && pm2 restart bouille
```

### 4. Sauvegardes (indispensable sur un serveur à la maison)

Tout le contenu tient dans **deux éléments** : le fichier de base (`/var/lib/montremoitabouille/payload.db`) et le dossier des photos (`~/montremoitabouille/media`). Exemple de sauvegarde quotidienne (crontab) :

```bash
0 3 * * * sqlite3 /var/lib/montremoitabouille/payload.db ".backup /var/backups/bouille-$(date +\%u).db" && tar czf /var/backups/bouille-media-$(date +\%u).tgz -C ~/montremoitabouille media
```

Copiez ces sauvegardes **hors de la maison** (cloud, NAS chez quelqu’un d’autre…) : une panne de disque ou un incident ne doit pas faire perdre le site.

## Tests

```bash
npm run test:int   # tests automatiques (base de test séparée dans data/test, jamais la base de démo)
```

Galeries clients : intégrité SHA-256 des originaux (envoi → téléchargement → ZIP), accès refusé sans lien / sans PIN / avant paiement / après régénération / après expiration, calcul du montant, actions admin, e-mails (PIN absent), purge.

```bash
npm run test:e2e   # nécessite le site lancé (npm run dev)
```
