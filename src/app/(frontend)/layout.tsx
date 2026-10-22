import type { Metadata, Viewport } from 'next'
import { Instrument_Serif, Manrope } from 'next/font/google'
import Link from 'next/link'
import Script from 'next/script'
import React from 'react'

import { Effects } from '@/components/Effects'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { getActiveTheme, getSettings } from '@/lib/data'
import { buildMetadata } from '@/lib/seo'
import { SITE_NAME, SITE_URL, logoSrc } from '@/lib/site'

import './styles.css'

// Polices hébergées par le site lui-même (pas d'appel à Google côté visiteur : bon pour le RGPD).
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-serif' })
const sans = Manrope({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans' })

// Le contenu vient du back-office : chaque page est générée à la demande pour être toujours à jour.
export const dynamic = 'force-dynamic'

export const viewport: Viewport = { themeColor: '#16110E', colorScheme: 'dark' }

export async function generateMetadata(): Promise<Metadata> {
  const base = await buildMetadata({ path: '/' })
  return { ...base, metadataBase: new URL(SITE_URL), applicationName: SITE_NAME }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, activeTheme] = await Promise.all([getSettings(), getActiveTheme()])
  const accent = settings.accent || '#E8B48A'
  const logo = logoSrc(settings.logo)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${SITE_URL}/#studio`,
    name: SITE_NAME,
    description: settings.siteDescription || undefined,
    url: SITE_URL,
    logo: `${SITE_URL}${logo}`,
    email: settings.email || undefined,
    telephone: settings.phone || undefined,
    image: typeof settings.shareImage === 'object' && settings.shareImage?.url ? `${SITE_URL}${settings.shareImage.url}` : undefined,
    address: settings.city
      ? {
          '@type': 'PostalAddress',
          streetAddress: settings.address || undefined,
          postalCode: settings.postalCode || undefined,
          addressLocality: settings.city,
          addressCountry: 'FR',
        }
      : undefined,
    areaServed: settings.city || undefined,
    sameAs: [settings.instagram, settings.facebook].filter(Boolean),
    knowsAbout: ['Photographie de grossesse', 'Photographie de naissance', 'Photographie de bébé', 'Photographie d’enfant', 'Smash the cake', 'Bain de lait'],
  }

  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable}`} style={{ ['--accent' as string]: accent }}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        {activeTheme?.bannerText && (
          <Link href={`/#saison`} className="season-bar">
            {activeTheme.bannerText} — réservez votre créneau →
          </Link>
        )}
        <Header logo={logo} />
        <main id="contenu">{children}</main>
        <Footer />
        <Effects />
        {settings.analyticsProvider === 'umami' && settings.analyticsScriptUrl && settings.analyticsSiteId && (
          <Script src={settings.analyticsScriptUrl} data-website-id={settings.analyticsSiteId} strategy="afterInteractive" />
        )}
        {settings.analyticsProvider === 'plausible' && settings.analyticsScriptUrl && (
          <Script src={settings.analyticsScriptUrl} data-domain={new URL(SITE_URL).hostname} strategy="afterInteractive" />
        )}
      </body>
    </html>
  )
}
