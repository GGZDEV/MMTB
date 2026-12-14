'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

import { formatEuros, type Recapitulatif } from '@/lib/galeries/montant'

type Infos = {
  lien: string | null
  pin: string | null
  statut: string
  expireLe: string
  photosOffertesPrevues: number
  recap: Recapitulatif
  paiement?: { statut?: string | null; montantAttenduCentimes?: number | null } | null
  choisies: { id: number; nom: string; offerte: boolean }[]
  lightroom: string
}

const STATUTS: Record<string, string> = {
  brouillon: 'Brouillon (invisible pour le client)',
  envoyee: 'Envoyée au client',
  validee: 'Sélection validée',
  payee: 'Payée — tout est débloqué',
  expiree: 'Expirée',
}

const ligne: React.CSSProperties = { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', margin: '6px 0' }
// Les boutons Payload ont de grandes marges par défaut : on les resserre dans ce panneau.
const bouton: React.CSSProperties = { margin: 0 }
const code: React.CSSProperties = { padding: '6px 10px', background: 'var(--theme-elevation-100)', borderRadius: 4, wordBreak: 'break-all', fontFamily: 'monospace' }

/** Panneau de pilotage d'une galerie client : lien, PIN, sélection, paiement et actions. */
export function PanneauSeance() {
  const { id } = useDocumentInfo()
  const [infos, setInfos] = useState<Infos | null>(null)
  const [message, setMessage] = useState('')
  const [occupe, setOccupe] = useState(false)

  const charger = useCallback(async () => {
    if (!id) return
    const r = await fetch(`/api/galeries-clients/seances/${id}/infos`, { credentials: 'include' })
    if (r.ok) setInfos(await r.json())
  }, [id])

  useEffect(() => {
    const t = setTimeout(charger, 0)
    const i = setInterval(charger, 15000)
    return () => {
      clearTimeout(t)
      clearInterval(i)
    }
  }, [charger])

  if (!id) return <p>Enregistrez la galerie : le lien et le code PIN seront créés automatiquement.</p>
  if (!infos) return <p>Chargement…</p>

  async function action(nom: string, confirmer?: string, corps?: object) {
    if (confirmer && !window.confirm(confirmer)) return
    setOccupe(true)
    const r = await fetch(`/api/galeries-clients/seances/${id}/${nom}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps ?? {}),
    })
    const rep = await r.json().catch(() => ({}))
    setMessage(rep.erreur || rep.avertissement || rep.message || '')
    setOccupe(false)
    await charger()
    // Le statut affiché dans le formulaire vient de la base : on recharge pour l'actualiser.
    if (r.ok) setTimeout(() => window.location.reload(), 1200)
  }

  const copier = async (texte: string, quoi: string) => {
    await navigator.clipboard.writeText(texte)
    setMessage(`${quoi} copié.`)
  }

  const { recap } = infos
  const offertesCochees = recap.offertes
  const enAttente = infos.paiement?.statut === 'en_attente'

  return (
    <div style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, margin: '0 0 1.5rem' }}>
      <h3 style={{ marginTop: 0 }}>{STATUTS[infos.statut] ?? infos.statut}</h3>

      <div style={ligne}>
        <strong>Lien client :</strong>
        {infos.lien && <span style={code}>{infos.lien}</span>}
        {infos.lien && (
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" onClick={() => copier(infos.lien!, 'Lien')}>
            Copier
          </button>
        )}
      </div>
      {infos.pin && (
        <div style={ligne}>
          <strong>Code PIN :</strong>
          <span style={{ ...code, letterSpacing: 4 }}>{infos.pin}</span>
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" onClick={() => copier(infos.pin!, 'PIN')}>
            Copier
          </button>
          <small>À transmettre par SMS ou de vive voix, jamais dans le même e-mail que le lien.</small>
        </div>
      )}

      <div style={ligne}>
        <strong>Photos offertes cochées :</strong> {offertesCochees} / {infos.photosOffertesPrevues}
        {offertesCochees !== infos.photosOffertesPrevues && <span style={{ color: 'var(--theme-warning-500)' }}>⚠ cochez « Offerte » sur les photos ci-dessous</span>}
      </div>
      <div style={ligne}>
        <strong>Ajoutées par le client :</strong> {recap.supplements}
        {recap.gratuites > 0 && <> (dont {recap.gratuites} offerte(s) par le tarif dégressif)</>} ={' '}
        <strong>{formatEuros(recap.montantCentimes)}</strong>
        {enAttente && <span>— paiement attendu : {formatEuros(infos.paiement?.montantAttenduCentimes ?? 0)}</span>}
      </div>
      {infos.choisies.length > 0 && (
        <div style={ligne}>
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" onClick={() => copier(infos.lightroom, 'Liste pour Lightroom')}>
            Copier la liste pour Lightroom ({infos.choisies.length})
          </button>
          <small>Dans Lightroom : Bibliothèque › filtre Texte › Nom de fichier › Contient, puis collez.</small>
        </div>
      )}

      <div style={{ ...ligne, marginTop: 12 }}>
        {infos.statut === 'brouillon' ? (
          <button type="button" style={bouton} className="btn btn--style-primary btn--size-small" disabled={occupe} onClick={() => action('envoyer', 'Activer la galerie et envoyer le lien au client par e-mail ?')}>
            Envoyer la galerie au client
          </button>
        ) : (
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" disabled={occupe} onClick={() => action('envoyer', 'Renvoyer l’e-mail avec le lien au client ?')}>
            Renvoyer l’e-mail
          </button>
        )}
        {infos.statut === 'validee' && (
          <button type="button" style={bouton} className="btn btn--style-primary btn--size-small" disabled={occupe} onClick={() => action('debloquer', `Confirmer la réception de ${formatEuros(infos.paiement?.montantAttenduCentimes ?? 0)} et débloquer toutes les photos ?`)}>
            Paiement reçu → débloquer
          </button>
        )}
        {(infos.statut === 'validee' || infos.statut === 'payee') && (
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" disabled={occupe} onClick={() => action('rouvrir', 'Rouvrir la sélection ? Le client pourra modifier ses choix (le paiement éventuel est remis à zéro).')}>
            Rouvrir la sélection
          </button>
        )}
        <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" disabled={occupe} onClick={() => action('prolonger', undefined, { jours: 30 })}>
          Prolonger de 30 jours
        </button>
        <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" disabled={occupe} onClick={() => action('regenerer-lien', 'Créer un nouveau lien ? L’ancien cessera immédiatement de fonctionner.')}>
          Régénérer le lien
        </button>
        {infos.pin && (
          <button type="button" style={bouton} className="btn btn--style-secondary btn--size-small" disabled={occupe} onClick={() => action('regenerer-pin', 'Créer un nouveau PIN ? L’ancien cessera immédiatement de fonctionner.')}>
            Régénérer le PIN
          </button>
        )}
      </div>
      {message && <p role="status" style={{ marginBottom: 0 }}>{message}</p>}
    </div>
  )
}
