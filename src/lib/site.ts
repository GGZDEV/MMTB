export const SITE_URL = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '')
export const SITE_NAME = 'Montre moi ta bouille !'

/** Teintes chaudes des cadres photo vides, reprises de la maquette. */
export const TONES = ['#3A2A21', '#2C211B', '#4A3427', '#33261F', '#402E24', '#2C211B']
export const toneAt = (i: number) => TONES[i % TONES.length]

/** Les teintes de la maquette pour chaque thème connu, sinon une teinte neutre. */
export const themeTone = (title: string, i = 0) => {
  const t = title.toLowerCase()
  if (t.includes('noël') || t.includes('noel')) return { tone: '#4A2B26', bg: '#241915', border: '#3E2A22', label: '#D3B5A6' }
  if (t.includes('forêt') || t.includes('foret') || t.includes('automne'))
    return { tone: '#3A3524', bg: '#1F1C14', border: '#37321F', label: '#C8BC9C' }
  return { tone: toneAt(i + 2), bg: '#241915', border: '#3E2A22', label: '#C2AA96' }
}

/** Les fichiers du back-office sont servis par le site lui-même : on garde une adresse relative pour next/image. */
export const localSrc = (url?: string | null) => (url ? url.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, '') : null)

type MediaLike = { url?: string | null; sizes?: Record<string, { url?: string | null } | undefined> | null }

/**
 * Adresse d'une version allégée créée à l'envoi (« card » 960 px, « large » 2560 px, en WebP qualité 92),
 * sinon l'original. Les originaux des appareils photo (20 Mpx, 5 à 8 Mo) sont trop lourds à
 * retravailler à la volée : le serveur y passait jusqu'à 20 s et pouvait manquer de mémoire.
 */
export const mediaSrc = (img: MediaLike | null | undefined, size: 'card' | 'large'): string | null => {
  if (!img) return null
  const order = size === 'card' ? ['card', 'large'] : ['large', 'card']
  for (const name of order) {
    const url = img.sizes?.[name]?.url
    if (url) return localSrc(url)
  }
  return localSrc(img.url)
}

/** Logo choisi dans le back-office (Mes coordonnées › Apparence), sinon celui fourni avec le site. */
export const logoSrc = (logo?: unknown): string => {
  const url = logo && typeof logo === 'object' && 'url' in logo ? localSrc((logo as { url?: string | null }).url) : null
  return url || '/logo.png'
}
