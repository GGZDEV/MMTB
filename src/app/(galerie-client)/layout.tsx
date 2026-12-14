import type { Metadata, Viewport } from 'next'
import { Instrument_Serif, Manrope } from 'next/font/google'
import React from 'react'

import { getSettings } from '@/lib/data'
import { SITE_NAME, logoSrc } from '@/lib/site'

import '../(frontend)/styles.css'
import './galerie-client.css'

/**
 * Gabarit des galeries privées : volontairement SANS statistiques ni script tiers
 * (l'adresse contient le lien secret), jamais indexé, aucune adresse transmise aux autres sites.
 */
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif' })
const sans = Manrope({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans' })

export const dynamic = 'force-dynamic'
export const viewport: Viewport = { themeColor: '#16110E', colorScheme: 'dark' }
export const metadata: Metadata = {
  title: `Votre galerie — ${SITE_NAME}`,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
}

export default async function GalerieLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable}`} style={{ ['--accent' as string]: settings.accent || '#E8B48A' }}>
      <body className="gc-body">
        <header className="gc-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc(settings.logo)} alt="" width={40} height={40} />
          <span>{SITE_NAME}</span>
        </header>
        <main id="contenu">{children}</main>
      </body>
    </html>
  )
}
