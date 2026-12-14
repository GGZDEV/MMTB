import type { CSSProperties } from 'react'

/** Cadrage d'une photo dans son cadre : point visé (en %) et zoom (1 = photo entière en largeur ou hauteur). */
export type Cadrage = { x: number; y: number; zoom: number }

export type Cadrages = Record<string, Cadrage>

const borne = (v: unknown, min: number, max: number, defaut: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : defaut

/** Lit un cadrage enregistré (valeurs bornées), ou null. */
export function lireCadrage(valeur: unknown): Cadrage | null {
  if (!valeur || typeof valeur !== 'object') return null
  const v = valeur as Record<string, unknown>
  return { x: borne(v.x, 0, 100, 50), y: borne(v.y, 0, 100, 50), zoom: borne(v.zoom, 1, 3, 1) }
}

export function cadrageDe(cadrages: unknown, cle: string): Cadrage | null {
  if (!cadrages || typeof cadrages !== 'object') return null
  return lireCadrage((cadrages as Record<string, unknown>)[cle])
}

/** Style de l'image : cadrage choisi, sinon point d'intérêt de la photo (bibliothèque), sinon centre. */
export function styleImage(cadrage: Cadrage | null | undefined, focalX?: number | null, focalY?: number | null): CSSProperties {
  const x = cadrage?.x ?? focalX ?? 50
  const y = cadrage?.y ?? focalY ?? 50
  const zoom = cadrage?.zoom ?? 1
  return {
    objectFit: 'cover',
    objectPosition: `${x}% ${y}%`,
    ...(zoom > 1 ? { transform: `scale(${zoom})`, transformOrigin: `${x}% ${y}%` } : {}),
  }
}
