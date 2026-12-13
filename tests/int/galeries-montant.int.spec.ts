// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { calculerMontant, euroVersCentimes, formatEuros } from '@/lib/galeries/montant'
import { chiffrer, dechiffrer, egalTempsConstant, nouveauPin, nouveauToken, tokenValide } from '@/lib/galeries/securite'

describe('Galeries clients — calcul du montant', () => {
  const p = (offerte: boolean, selectionnee: boolean) => ({ offerte, selectionnee })

  it('aucun supplément choisi : 0 €', () => {
    const r = calculerMontant([p(true, false), p(true, false), p(false, false)], 1500)
    expect(r).toEqual({ offertes: 2, supplements: 0, prixUnitaireCentimes: 1500, montantCentimes: 0 })
  })

  it('compte seulement les photos choisies hors offertes', () => {
    const photos = [p(true, false), p(true, true), p(false, true), p(false, true), p(false, false)]
    const r = calculerMontant(photos, 1500)
    expect(r.supplements).toBe(2)
    expect(r.montantCentimes).toBe(3000)
  })

  it('prix configurable avec centimes, sans erreur d’arrondi', () => {
    expect(euroVersCentimes(12.9)).toBe(1290)
    expect(calculerMontant([p(false, true), p(false, true), p(false, true)], euroVersCentimes(0.1)).montantCentimes).toBe(30)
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
