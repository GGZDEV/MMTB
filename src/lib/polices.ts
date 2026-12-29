import { Instrument_Serif, Manrope } from 'next/font/google'

/**
 * Les deux polices du site : Instrument Serif (titres) et Manrope (texte), choix du propriétaire (MMTB-12).
 * Hébergées par le site lui-même (pas d'appel à Google côté visiteur : bon pour le RGPD).
 */
const titre = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-titre' })
const texte = Manrope({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-texte' })

export const policesSite = `${titre.variable} ${texte.variable}`
