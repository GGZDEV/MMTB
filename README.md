# Montre moi ta bouille !

Site du studio photo (grossesse, naissance, bébé, enfant), avec son back-office.

- **Site** : Next.js 16 (React 19), CSS simple dans `src/app/(frontend)/styles.css`.
- **Back-office** : [Payload CMS 3](https://payloadcms.com), intégré au même projet, en français, à l’adresse `/admin`.
- **Base de données** : SQLite (un seul fichier, facile à sauvegarder).
- **Images** : envoyées dans le back-office, redimensionnées automatiquement (WebP/AVIF).

## Démarrer en local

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
- **Formulaire de contact** : chaque demande est enregistrée dans *Réservations › Demandes de contact* et envoyée par e-mail (si le SMTP est configuré). Elle peut aussi être transmise en JSON à une autre adresse (`CONTACT_WEBHOOK_URL`).
- **Cal** : dans *Réglages du site › Réservation (Cal)*, renseignez l’adresse de votre Cal et le lien de l’événement : un bouton « Choisir un créneau en ligne » apparaît dans le bloc contact et ouvre l’agenda par-dessus le site. L’acompte en ligne se règle côté Cal (application Stripe de Cal, sur l’événement).
- **Couleur d’accent** : *Réglages du site › Apparence* (4 teintes de la maquette).
- **Statistiques** : *Réglages du site › Statistiques* (Umami ou Plausible, sans cookies → pas de bandeau).
- **Instagram** : renseignez `INSTAGRAM_ACCESS_TOKEN` (compte pro ou créateur) pour afficher les 6 dernières publications.
- **Protection des photos** : clic droit et glisser-déposer désactivés sur les images (protection légère : une capture d’écran reste possible).

## Déploiement sur OVH

Le site a besoin de Node.js : il faut un **VPS** (ou un serveur dédié), pas un hébergement mutualisé. Le serveur qui héberge déjà Cal convient.

### 1. Première installation

```bash
# Sur le serveur (Ubuntu/Debian), en tant qu’utilisateur non root
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm install -g pm2
git clone <url-du-repo> ~/montremoitabouille && cd ~/montremoitabouille
sudo mkdir -p /var/lib/montremoitabouille && sudo chown $USER /var/lib/montremoitabouille
cp .env.example .env && nano .env
#   DATABASE_URL=file:/var/lib/montremoitabouille/payload.db
#   PAYLOAD_SECRET=<longue chaîne aléatoire>
#   NEXT_PUBLIC_SERVER_URL=https://montremoitabouille.com
#   SMTP_* : identifiants de la boîte mail OVH (ssl0.ovh.net, port 465)
npm ci && npm run build
pm2 start npm --name bouille -- start && pm2 save && pm2 startup
```

Au premier démarrage, la base est créée automatiquement (migrations). Ouvrez ensuite `https://montremoitabouille.com/admin` : la première visite propose de **créer le compte administrateur**.

### 2. Nom de domaine et HTTPS (nginx)

Dans l’espace client OVH, faites pointer `montremoitabouille.com` et `www` (enregistrements A/AAAA) vers l’IP du serveur, puis :

```nginx
server {
  server_name montremoitabouille.com www.montremoitabouille.com;
  client_max_body_size 50M;   # envoi de photos haute définition
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
sudo certbot --nginx -d montremoitabouille.com -d www.montremoitabouille.com
```

### 3. Mettre à jour le site

```bash
cd ~/montremoitabouille && git pull && npm ci && npm run build && pm2 restart bouille
```

### 4. Sauvegardes

Tout le contenu tient dans **deux éléments** : le fichier de base (`/var/lib/montremoitabouille/payload.db`) et le dossier des photos (`~/montremoitabouille/media`). Exemple de sauvegarde quotidienne (crontab) :

```bash
0 3 * * * sqlite3 /var/lib/montremoitabouille/payload.db ".backup /var/backups/bouille-$(date +\%u).db" && tar czf /var/backups/bouille-media-$(date +\%u).tgz -C ~/montremoitabouille media
```

Pensez à copier ces sauvegardes hors du serveur (ex. Backup Storage OVH).

## Tests

```bash
npm run test:e2e   # nécessite le site lancé (npm run dev)
```
