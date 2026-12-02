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
| `src/collections/` | Les types de contenu du back-office : prestations, séances à thème, galerie, avis, pages simples, images, demandes de contact, comptes |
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

## Fonctionnement côté métier

- **Prestations** : ajoutées / réordonnées (glisser-déposer) dans le back-office. Chacune a sa page `/prestations/<adresse>` et apparaît dans les filtres de la galerie et le formulaire.
- **Séances à thème** : chaque thème a des dates « début / fin de mise en avant ». Pendant cette période, le **bandeau en haut du site** et le **bloc « En ce moment »** de l’accueil s’affichent automatiquement. Hors période, rien n’apparaît.
- **Galerie** : chaque photo est rattachée à une prestation (ou à un thème → filtre « Saisonnier »). Cochez « Sur l’accueil » pour les 6 photos de la page d’accueil ; l’ordre se règle par glisser-déposer.
- **Réservation / contact (Cal)** : dans *Réglages du site › Réservation (Cal)*, renseignez l’adresse de votre Cal et le lien de l’événement (ou `forms/…` pour un formulaire de routage Cal). Deux affichages au choix :
  - **Formulaire Cal intégré** (par défaut) : le formulaire de réservation de Cal s’affiche directement dans le bloc contact de l’accueil, aux couleurs du site. C’est Cal qui gère les e-mails / SMS de confirmation.
  - **Formulaire du site + bouton Cal** : le formulaire du site reste affiché, et un bouton ouvre Cal par-dessus la page.
  - Si le lien de l’événement est vide, c’est le formulaire du site qui s’affiche.
- **Formulaire du site** (quand Cal n’est pas intégré) : chaque demande est enregistrée dans *Réservations › Demandes de contact* et envoyée par e-mail (si le SMTP est configuré). Elle peut aussi être transmise en JSON à une autre adresse (`CONTACT_WEBHOOK_URL`).
- **Couleur d’accent** : *Réglages du site › Apparence* (4 teintes de la maquette).
- **Logo** : *Réglages du site › Apparence › Logo* (PNG carré, fond transparent, en clair). Sans logo choisi, c’est `public/logo.png` qui s’affiche. Les icônes d’onglet / téléphone sont `src/app/icon.png` et `src/app/apple-icon.png`.
- **Statistiques** : *Réglages du site › Statistiques* (Umami ou Plausible, sans cookies → pas de bandeau).
- **Instagram** : renseignez `INSTAGRAM_ACCESS_TOKEN` (compte pro ou créateur) pour afficher les 6 dernières publications.
- **Protection des photos** : clic droit et glisser-déposer désactivés sur les images (protection légère : une capture d’écran reste possible).

## Mise en ligne avec Docker (https://mmtb.ggz.ovh)

Le site est publié par **Deployer** (projet `montre-moi-ta-bouille`) sur le serveur Applications, à partir de la recette du dépôt :

- `Dockerfile` : construit le site (Node 22) ; `docker/entrypoint.sh` prépare la clé secrète puis lance `next start`.
- `compose.yaml` : un seul service, port **192.168.1.236:3200**, redémarrage automatique, mémoire limitée à 768 Mo, journaux limités (3 × 10 Mo).
- `deploy/application.json` : recette Deployer (adresse de vérification, texte attendu, adresse interne pour le domaine).

**Données conservées** entre les mises à jour, dans deux volumes Docker nommés :

| Volume (projet `application-montre-moi-ta-bouille`) | Dans le conteneur | Contenu |
| --- | --- | --- |
| `donnees` | `/app/data` | base SQLite `payload.db` + clé secrète `.payload-secret` |
| `photos` | `/app/media` | photos envoyées depuis l’admin |

**Clé secrète (`PAYLOAD_SECRET`)** : elle n’est jamais dans Git. Au premier démarrage, le script d’entrée la génère au hasard et l’enregistre dans `/app/data/.payload-secret` (volume `donnees`) ; elle est relue aux démarrages suivants, donc les sessions de l’admin restent valides après une mise à jour. Pour imposer une autre clé, définir `PAYLOAD_SECRET` dans l’environnement du conteneur. Les réglages facultatifs (SMTP, Instagram, webhook) s’ajoutent dans `environment` de `compose.yaml` en référence à des variables du serveur (ex. `SMTP_PASS: ${MMTB_SMTP_PASS:-}`), jamais en clair.

Au premier lancement, la base est vide (migrations appliquées automatiquement) : ouvrir `https://mmtb.ggz.ovh/admin` pour **créer le compte administrateur**. Sauvegarder les deux volumes (ex. `docker run --rm -v application-montre-moi-ta-bouille_donnees:/d -v $PWD:/b alpine tar czf /b/donnees.tgz -C /d .`).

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
npm run test:e2e   # nécessite le site lancé (npm run dev)
```
