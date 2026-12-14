import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { fr } from '@payloadcms/translations/languages/fr'
import fs from 'fs'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Photos } from './collections/Photos'
import { PhotosClients } from './collections/PhotosClients'
import { Prestations } from './collections/Prestations'
import { Requests } from './collections/Requests'
import { SeancesClients } from './collections/SeancesClients'
import { Testimonials } from './collections/Testimonials'
import { Themes } from './collections/Themes'
import { Users } from './collections/Users'
import { Faq } from './globals/Faq'
import { Home } from './globals/Home'
import { Settings } from './globals/Settings'
import { reprendreEnAttente } from './lib/galeries/apercus'
import { planifierPurge } from './lib/galeries/purge'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

// SQLite crée le fichier de base mais pas son dossier : on crée le dossier s'il manque
// (ex. ./data sur un clone neuf), sinon le démarrage ou « npm run seed » échoue.
const databaseURL = process.env.DATABASE_URL || ''
if (databaseURL.startsWith('file:')) {
  const dbFile = databaseURL.slice('file:'.length).replace(/^\/\/(?=\/|[A-Za-z]:)/, '')
  fs.mkdirSync(path.dirname(path.resolve(dbFile)), { recursive: true })
}

// E-mails : uniquement si un serveur SMTP est configuré (ex. OVH). Sinon, les e-mails sont écrits dans la console.
const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || 'site@montremoitabouille.com',
      defaultFromName: 'Montre moi ta bouille !',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 465),
        secure: Number(process.env.SMTP_PORT || 465) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
    })
  : undefined

export default buildConfig({
  serverURL,
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — Montre moi ta bouille !' },
    livePreview: undefined,
  },
  i18n: {
    supportedLanguages: { fr },
    fallbackLanguage: 'fr',
  },
  collections: [Prestations, Themes, Photos, Testimonials, Pages, Media, Requests, SeancesClients, PhotosClients, Users],
  globals: [Home, Faq, Settings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: sqliteAdapter({
    client: { url: databaseURL },
    prodMigrations: migrations,
  }),
  email,
  sharp,
  onInit: async (payload) => {
    // Galeries clients : reprend les aperçus interrompus (ex. redémarrage pendant un envoi).
    await reprendreEnAttente(payload).catch((e) => payload.logger.warn({ err: e }, 'Reprise des aperçus impossible'))
    // Galeries clients : passage en « expirée » et suppression des fichiers N jours après (chaque jour).
    planifierPurge(payload)
  },
  plugins: [
    seoPlugin({
      collections: ['prestations', 'themes', 'pages'],
      uploadsCollection: 'media',
      tabbedUI: false,
      generateTitle: ({ doc }) => `${doc?.title ?? ''} — Montre moi ta bouille !`,
      generateDescription: ({ doc }) => doc?.excerpt ?? '',
    }),
  ],
})
