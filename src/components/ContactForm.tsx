'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'

import { sendContact, type ContactState } from '@/app/(frontend)/actions'

type Props = {
  sessionTypes: string[]
  places: readonly string[]
  sources: readonly string[]
  successMessage: string
  privacyHref?: string
}

const initial: ContactState = { status: 'idle' }

export function ContactForm({ sessionTypes, places, sources, successMessage, privacyHref }: Props) {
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
      <div className="field">
        <label htmlFor="f-sessionType">Type de séance</label>
        <select {...field('sessionType')}>
          {sessionTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="f-wishedDate">Date souhaitée / terme</label>
        <input type="date" {...field('wishedDate')} />
      </div>
      <div className="field">
        <label htmlFor="f-place">Lieu</label>
        <select {...field('place')}>
          {places.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="f-source">Comment m’avez-vous connue ?</label>
        <select {...field('source')}>
          <option value="">—</option>
          {sources.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="field field--full">
        <label htmlFor="f-message">Parlez-moi de vous (ou de votre idée)</label>
        <textarea rows={4} {...field('message')} />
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
