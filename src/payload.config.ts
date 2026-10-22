import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Photos } from './collections/Photos'
import { Prestations } from './collections/Prestations'
import { Requests } from './collections/Requests'
import { Testimonials } from './collections/Testimonials'
import { Themes } from './collections/Themes'
import { Users } from './collections/Users'
import { Faq } from './globals/Faq'
import { Home } from './globals/Home'
import { Settings } from './globals/Settings'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const serverURL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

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
  collections: [Prestations, Themes, Photos, Testimonials, Pages, Media, Requests, Users],
  globals: [Home, Faq, Settings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: sqliteAdapter({
    client: { url: process.env.DATABASE_URL || '' },
    prodMigrations: migrations,
  }),
  email,
  sharp,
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
