# Contexte du projet — Montre moi ta bouille !

Ce fichier résume tout ce qui a été décidé lors de la création du site, pour reprendre le travail sur n'importe quel poste. Le fonctionnement technique et le déploiement sont dans `README.md`.

## Le projet

- Site vitrine + back-office d'un studio photo **grossesse, naissance, bébé, enfant** (aussi bain de lait, smash the cake, séances à thème saisonnières).
- Nom : **Montre moi ta bouille !** — domaine prévu : **montremoitabouille.com** (pas encore acheté/configuré).
- Le contenu sera administré surtout par **la compagne du propriétaire, qui ne code pas** → tout doit rester modifiable depuis le back-office (`/admin`), avec des libellés et aides en français simple.
- Site **uniquement en français**, **uniquement en thème sombre** (celui de la maquette).

## Maquette de référence

- Design (canvas claude.ai) : https://claude.ai/code/artifact/ab709a4d-7667-440c-8cdc-985ff7e01ee8 — artboards « Accueil — Desktop » (1440) et « Accueil — Mobile » (390).
- Couleurs : fond `#16110E`, fond alterné `#1E1713`, surfaces `#2A1F19`, texte `#EFE4D8` / `#F6ECE1`, texte secondaire `#CBBBAA` / `#B5A492`, accent par défaut `#E8B48A` (variantes proposées : `#D9A0A0`, `#C9B27C`, `#B8C4A8`).
- Polices : **Instrument Serif** (titres, avec une partie en italique couleur d'accent) + **Manrope** (texte).
- Les cadres photo vides affichent une étiquette `[PHOTO — …]` sur un fond teinté ; les infos inconnues sont écrites `[ENTRE CROCHETS]` (tarifs, prénom, ville, délais…). Le propriétaire les remplira lui-même dans le back-office.

## Choix techniques (et pourquoi)

- **Next.js 16 + Payload CMS 3** dans un seul projet : techno répandue et maintenable, back-office généré automatiquement et utilisable sans code.
- **SQLite** (`@payloadcms/db-sqlite`) : un seul fichier, simple à sauvegarder, suffisant pour un site vitrine. Migrations dans `src/migrations/` appliquées au démarrage en production (`prodMigrations`).
- **CSS simple** avec variables (`src/app/(frontend)/styles.css`), pas de Tailwind. `--accent` vient des réglages du back-office.
- Pages rendues à la demande (`dynamic = 'force-dynamic'`) : toute modification du back-office est visible immédiatement.
- Hébergement visé : **VPS OVH** (le même serveur qui héberge déjà l'instance **Cal** auto-hébergée du propriétaire), Node + PM2 + nginx. Pas de Docker. Voir `README.md`.

## Réponses du propriétaire aux questions de cadrage

- Pages : accueil + une page par prestation + galerie complète + séances à thème (liste et une page par thème) + pages légales + FAQ. « À propos » et « Contact » restent des **ancres** sur l'accueil. Liens du menu : vraie page si elle existe, sinon ancre.
- Bandeau saisonnier : **affichage automatique selon des dates de début/fin** saisies dans le back-office.
- Nouvelles prestations : pas prévues tout de suite, mais **doit rester possible sans code** (fait : collection `prestations`).
- Galerie : même nombre de photos que la maquette sur l'accueil (6, cochées « Sur l'accueil »), galerie complète qui grandit avec les ajouts, **ordre manuel**, **agrandissement plein écran**. Le propriétaire pensait que le filtre pouvait rester « visuel » : il a été rendu **fonctionnel** (à confirmer avec lui).
- Images : optimisées (WebP/AVIF) ✔, **protégées** (clic droit/glisser désactivés ✔ ; filigrane ✘ pas fait).
- Galerie privée clients : à rediscuter (peut-être un service externe type Pixieset plutôt que du développement).
- Contact : le propriétaire utilise **Cal auto-hébergé**. Il voulait soit intégrer Cal, soit envoyer le formulaire par API. Champs voulus : nom, prénom, téléphone, e-mail, lieu, « comment avez-vous connu le studio », consentement RGPD (+ type de séance, date/terme, message). Message de confirmation après envoi : oui. Anti-spam : « on passe par Cal » (un piège à robots invisible a quand même été ajouté).
- Créneaux réservables en ligne : non. **Paiement en ligne / cartes cadeaux : oui** (pas encore fait).
- Menu mobile : **menu déroulant** ✔. En-tête collant : oui ✔. Couleur d'accent : **configurable** ✔. Flux Instagram : oui ✔ (nécessite un jeton). Avis clients : oui ✔ (saisis à la main). Animations : **sobres** ✔.
- SEO : « tout doit être optimisé » ✔. Statistiques : oui ✔ (Umami/Plausible, sans cookies).
- Textes légaux (mentions, CGV) : **pas encore rédigés** → modèles à trous fournis.
- Accessibilité : pas d'exigence formulée ; bonnes pratiques appliquées (labels, contrastes, navigation clavier, lien d'évitement).

## Ce qui est fait

- Accueil fidèle à la maquette, desktop et mobile (vérifié en captures d'écran).
- Pages : `/prestations`, `/prestations/[slug]`, `/seances-a-theme`, `/seances-a-theme/[slug]`, `/galerie`, `/faq`, `/[slug]` (pages simples : mentions légales, CGV, confidentialité), 404.
- Back-office en français : Prestations, Séances à thème, Galerie, Avis clients, Pages simples, Images, Demandes de contact, Comptes ; contenus uniques Page d'accueil, Questions fréquentes, Réglages du site (coordonnées, couleur, Cal, SEO, statistiques).
- Formulaire : validation, enregistrement dans « Demandes de contact », e-mail de notification (si SMTP configuré), transfert JSON optionnel (`CONTACT_WEBHOOK_URL`). Testé.
- Bouton Cal (fenêtre par-dessus le site) quand « Lien de l'événement » est renseigné. **Non testé** faute d'accès à l'instance Cal.
- SEO : métadonnées par page (plugin SEO de Payload), Open Graph, sitemap, robots, données structurées (ProfessionalService, Service, FAQPage, fil d'Ariane).
- `npm run seed` : contenu de démonstration + 12 photos factices générées. Build de production OK.

## Ce qui reste à faire

1. **Déploiement OVH** (VPS) + domaine + HTTPS — procédure dans `README.md`.
2. **Cal** : tester le bouton avec la vraie instance ; décider si le formulaire doit aussi alimenter Cal (Cal n'a pas d'API publique de « prospects » : piste n8n/webhook ou formulaires de routage Cal).
3. **Paiement d'acompte** : a priori via l'application Stripe de Cal. **Cartes cadeaux** : à concevoir.
4. **E-mails** : renseigner le SMTP OVH dans `.env` (sinon les notifications ne partent pas).
5. **Instagram** : créer un jeton (compte pro/créateur) ; il expire tous les 60 jours → prévoir un renouvellement automatique.
6. **Filigrane** sur les photos (non fait).
7. **Avis Google** (actuellement avis saisis à la main).
8. **Galerie privée clients** : choisir entre service externe et développement.
9. Remplacer tous les `[ENTRE CROCHETS]`, les photos factices et rédiger mentions légales / CGV.
10. ~~La config ESLint cassée~~ — réparé : `npm run lint` passe (config « flat » de eslint-config-next 16).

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
