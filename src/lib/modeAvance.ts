import type { Condition } from 'payload'

/**
 * « Mode avancé » : réglage du compte (Comptes › Mode avancé). Sans lui, le back-office
 * cache les réglages techniques (adresse des pages, référencement, Cal, statistiques…)
 * pour rester simple. Ce n'est PAS une protection : seulement de l'affichage.
 */
export const estAvance = (user: unknown): boolean =>
  Boolean(user && typeof user === 'object' && (user as { modeAvance?: boolean }).modeAvance)

/** Condition d'affichage d'un champ réservé au mode avancé. */
export const siAvance: Condition = (_data, _siblingData, { user }) => estAvance(user)

/** Pour `admin.hidden` d'une collection ou d'un contenu unique : masqué en mode simple. */
export const cacheSiSimple = ({ user }: { user: unknown }) => !estAvance(user)
