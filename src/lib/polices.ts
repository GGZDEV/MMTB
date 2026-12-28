import { Andika, Grandstander } from 'next/font/google'

/**
 * Les deux polices du site, choisies ensemble pour leur lien avec l'enfance :
 * - Grandstander (titres) : lettres rondes et un peu de travers, comme une bouille ;
 * - Andika (texte) : dessinée pour les enfants qui apprennent à lire, très lisible.
 * Hébergées par le site lui-même (pas d'appel à Google côté visiteur : bon pour le RGPD).
 */
const titre = Grandstander({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-titre' })
const texte = Andika({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-texte' })

export const policesSite = `${titre.variable} ${texte.variable}`
