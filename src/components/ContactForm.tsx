'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'

import { sendContact, type ContactState } from '@/app/(frontend)/actions'

type Props = {
  successMessage: string
  privacyHref?: string
}

/** Formules du type d'événement Cal « Mini-séance de Noël » (même choix que dans Cal). */
const FORMULES = [
  '5 photos HD retouchées offertes (1 enfant)',
  '7 photos HD retouchées offertes (2 enfants et plus)',
  'Je ne sais pas encore',
]

const initial: ContactState = { status: 'idle' }

export function ContactForm({ successMessage, privacyHref }: Props) {
  const [state, action, pending] = useActionState(sendContact, initial)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const v = state.values ?? {}
  const err = state.errors ?? {}

  useEffect(() => {
    if (state.status !== 'idle') statusRef.current?.focus()
  }, [state])

  if (state.status === 'ok') {
    return (
      <p ref={statusRef} tabIndex={-1} className="form-status form-status--ok" role="status">
        {successMessage}
      </p>
    )
  }

  const field = (name: string) => ({
    id: `f-${name}`,
    name,
    defaultValue: v[name] ?? '',
    'aria-invalid': err[name] ? true : undefined,
    'aria-describedby': err[name] ? `f-${name}-err` : undefined,
  })
  const error = (name: string) =>
    err[name] ? (
      <span id={`f-${name}-err`} className="field__error">
        {err[name]}
      </span>
    ) : null

  return (
    <form className="form" action={action} noValidate>
      {state.status === 'error' && (
        <p ref={statusRef} tabIndex={-1} className="form-status form-status--error" role="alert">
          {state.message}
        </p>
      )}
      <div className="field">
        <label htmlFor="f-firstName">Prénom</label>
        <input type="text" autoComplete="given-name" required {...field('firstName')} />
        {error('firstName')}
      </div>
      <div className="field">
        <label htmlFor="f-lastName">Nom</label>
        <input type="text" autoComplete="family-name" required {...field('lastName')} />
        {error('lastName')}
      </div>
      <div className="field">
        <label htmlFor="f-email">E-mail</label>
        <input type="email" autoComplete="email" required {...field('email')} />
        {error('email')}
      </div>
      <div className="field">
        <label htmlFor="f-phone">Téléphone</label>
        <input type="tel" autoComplete="tel" required {...field('phone')} />
        {error('phone')}
      </div>
      <div className="field field--full">
        <label htmlFor="f-sessionType">Nombre de photos offertes</label>
        <select {...field('sessionType')}>
          {FORMULES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="field field--full">
        <label htmlFor="f-message">Qui vient à la séance ?</label>
        <textarea
          rows={4}
          required
          placeholder="Ex : 2 adultes et 2 enfants : Léo, 3 ans et Jade, 8 mois"
          {...field('message')}
        />
        {error('message')}
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-website">Ne pas remplir</label>
        <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="consent">
        <input id="f-consent" name="consent" type="checkbox" required aria-describedby={err.consent ? 'f-consent-err' : undefined} />
        <label htmlFor="f-consent">
          J’accepte que mes informations soient utilisées pour répondre à ma demande.{' '}
          {privacyHref && <Link href={privacyHref}>En savoir plus</Link>}
          {err.consent && (
            <>
              <br />
              <span id="f-consent-err" className="field__error">
                {err.consent}
              </span>
            </>
          )}
        </label>
      </div>
      <button type="submit" className="btn btn--primary form__submit" disabled={pending}>
        {pending ? 'Envoi…' : 'Envoyer ma demande'}
      </button>
    </form>
  )
}
