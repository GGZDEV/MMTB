import type { Prestation, Theme } from '@/payload-types'

/** Une séance proposée dans « Réservons votre séance », avec son événement Cal. */
export type ChoixSeance = {
  slug: string
  titre: string
  detail?: string
  lien: string
}

/** Accepte « mmtb/seance », « /mmtb/seance » ou l'adresse complète « https://cal…/mmtb/seance?x ». */
export function lienCal(valeur?: string | null): string {
  let v = (valeur ?? '').trim()
  if (!v) return ''
  try {
    if (/^https?:\/\//i.test(v)) v = new URL(v).pathname
  } catch {
    return ''
  }
  return v.replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '')
}

const terminee = (t: Theme) => {
  if (!t.promoEnd) return false
  const fin = new Date(t.promoEnd)
  fin.setHours(23, 59, 59, 999)
  return fin.getTime() < Date.now()
}

/**
 * Séances à choisir avant l'agenda : les prestations puis les séances à thème qui ont un
 * événement Cal (les séances à thème dont la période est passée sont masquées).
 */
export function choixSeances(prestations: Prestation[], themes: Theme[]): ChoixSeance[] {
  const choix: ChoixSeance[] = []
  for (const p of prestations) {
    const lien = lienCal(p.calEvent)
    if (lien) choix.push({ slug: p.slug ?? String(p.id), titre: p.title, detail: p.priceLabel ? `À partir de ${p.priceLabel}` : undefined, lien })
  }
  for (const t of themes) {
    const lien = lienCal(t.calEvent)
    // Même adresse qu'une prestation : on préfixe pour garder des choix distincts.
    const slug = t.slug ?? `theme-${t.id}`
    if (lien && !terminee(t)) choix.push({ slug: choix.some((c) => c.slug === slug) ? `theme-${slug}` : slug, titre: t.title, detail: t.period || undefined, lien })
  }
  return choix
}
