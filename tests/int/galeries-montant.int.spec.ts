// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { calculerMontant, euroVersCentimes, formatEuros, prixPour } from '@/lib/galeries/montant'
import { chiffrer, dechiffrer, egalTempsConstant, nouveauPin, nouveauToken, tokenValide } from '@/lib/galeries/securite'

const fixe = (prixUnitaireCentimes: number) => ({ prixUnitaireCentimes, offerteToutesLes: 0 })
const degressif = (prixUnitaireCentimes: number, offerteToutesLes: number) => ({ prixUnitaireCentimes, offerteToutesLes })

describe('Galeries clients — calcul du montant', () => {
  const p = (offerte: boolean, selectionnee: boolean) => ({ offerte, selectionnee })
  const ajoutees = (n: number) => Array.from({ length: n }, () => p(false, true))

  it('aucune photo ajoutée : 0 €', () => {
    const r = calculerMontant([p(true, false), p(true, false), p(false, false)], degressif(1500, 5))
    expect(r).toMatchObject({ offertes: 2, supplements: 0, gratuites: 0, montantCentimes: 0, economieCentimes: 0 })
  })

  it('compte seulement les photos ajoutées hors offertes', () => {
    const r = calculerMontant([p(true, false), p(true, true), p(false, true), p(false, true), p(false, false)], fixe(1500))
    expect(r.supplements).toBe(2)
    expect(r.montantCentimes).toBe(3000)
  })

  it('tarif dégressif : 1 photo sur 5 offerte (exemple de la maquette, 10 €)', () => {
    const t = degressif(1000, 5)
    expect([1, 4, 5, 6, 10, 12, 15, 20].map((n) => prixPour(n, t).montantCentimes)).toEqual([1000, 4000, 4000, 5000, 8000, 10000, 12000, 16000])
    const r = calculerMontant([p(true, false), ...ajoutees(12)], t)
    expect(r).toMatchObject({ supplements: 12, gratuites: 2, montantSansRemiseCentimes: 12000, economieCentimes: 2000, montantCentimes: 10000 })
  })

  it('0 (ou 1) = pas de remise ; prix avec centimes sans erreur d’arrondi', () => {
    expect(prixPour(10, degressif(1500, 0)).montantCentimes).toBe(15000)
    expect(prixPour(10, degressif(1500, 1)).montantCentimes).toBe(15000)
    expect(euroVersCentimes(12.9)).toBe(1290)
    expect(calculerMontant(ajoutees(3), fixe(euroVersCentimes(0.1))).montantCentimes).toBe(30)
    expect(euroVersCentimes(-3)).toBe(0)
    expect(formatEuros(3000).replace(/\s/g, ' ')).toBe('30 €')
  })
})

describe('Galeries clients — secrets', () => {
  it('token : 32 octets aléatoires en base64url', () => {
    const t = nouveauToken()
    expect(Buffer.from(t, 'base64url')).toHaveLength(32)
    expect(tokenValide(t)).toBe(true)
    expect(tokenValide('12')).toBe(false)
    expect(nouveauToken()).not.toBe(t)
  })

  it('PIN : 6 chiffres, chiffré et comparé en temps constant', () => {
    const pin = nouveauPin()
    expect(pin).toMatch(/^\d{6}$/)
    const c = chiffrer(pin)
    expect(c).not.toContain(pin)
    expect(dechiffrer(c)).toBe(pin)
    expect(dechiffrer(c.slice(0, -2) + 'xx')).toBeNull()
    expect(egalTempsConstant(pin, pin)).toBe(true)
    expect(egalTempsConstant(pin, '000000' === pin ? '111111' : '000000')).toBe(false)
  })
})
