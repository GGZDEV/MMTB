'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function EcranPin({ token, nomClient }: { token: string; nomClient: string }) {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function valider(e: React.FormEvent) {
    e.preventDefault()
    setEnvoi(true)
    setErreur('')
    const r = await fetch(`/galerie/${token}/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    }).catch(() => null)
    if (r?.ok) return router.refresh()
    setEnvoi(false)
    setPin('')
    setErreur(r?.status === 429 ? 'Trop d’essais. Patientez un peu avant de réessayer.' : 'Code incorrect.')
  }

  return (
    <section className="gc-message">
      <h1>
        Bonjour <em>{nomClient}</em>
      </h1>
      <p>Saisissez le code à 6 chiffres que le photographe vous a transmis.</p>
      <form onSubmit={valider} className="gc-pin">
        <label htmlFor="pin" className="sr-only">
          Code PIN
        </label>
        <input
          id="pin"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          autoFocus
          required
        />
        <button className="btn btn--primary" disabled={envoi || pin.length !== 6}>
          {envoi ? 'Vérification…' : 'Ouvrir ma galerie'}
        </button>
        {erreur && <p role="alert" className="gc-erreur">{erreur}</p>}
      </form>
    </section>
  )
}
