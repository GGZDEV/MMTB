'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { PhotosClient } from '@/payload-types'

type Envoi = { cle: string; nom: string; taille: number; charge: number; etat: 'attente' | 'envoi' | 'ok' | 'doublon' | 'erreur'; message?: string }

const PARALLELES = 3

/** Envoi des photos HD par glisser-déposer + grille des photos de la galerie. */
export function Televersement() {
  const { id } = useDocumentInfo()
  const [envois, setEnvois] = useState<Envoi[]>([])
  const [photos, setPhotos] = useState<PhotosClient[]>([])
  const [survol, setSurvol] = useState(false)
  const file = useRef<{ envoi: Envoi; fichier: File }[]>([])
  const actifs = useRef(0)
  const input = useRef<HTMLInputElement>(null)

  const charger = useCallback(async () => {
    if (!id) return
    const r = await fetch(`/api/photos-clients?where[seance][equals]=${id}&limit=0&depth=0&sort=ordre,nomOriginal`, {
      credentials: 'include',
    })
    if (r.ok) setPhotos((await r.json()).docs)
  }, [id])

  useEffect(() => {
    const t = setTimeout(charger, 0)
    return () => clearTimeout(t)
  }, [charger])

  // Tant que des aperçus se préparent, on rafraîchit la grille.
  const enPreparation = photos.some((p) => p.traitement === 'en_attente')
  const envoiEnCours = envois.some((e) => e.etat === 'attente' || e.etat === 'envoi')
  useEffect(() => {
    if (!enPreparation && !envoiEnCours) return
    const t = setInterval(charger, 3000)
    return () => clearInterval(t)
  }, [enPreparation, envoiEnCours, charger])

  const maj = (cle: string, m: Partial<Envoi>) => setEnvois((l) => l.map((e) => (e.cle === cle ? { ...e, ...m } : e)))

  const suivant = useCallback(function lancer() {
    while (actifs.current < PARALLELES && file.current.length) {
      const { envoi, fichier } = file.current.shift()!
      actifs.current++
      maj(envoi.cle, { etat: 'envoi' })
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `/api/galeries-clients/televersement?seance=${id}`)
      xhr.withCredentials = true
      xhr.setRequestHeader('Content-Type', 'image/jpeg')
      xhr.setRequestHeader('X-Nom-Fichier', encodeURIComponent(fichier.name))
      xhr.upload.onprogress = (e) => maj(envoi.cle, { charge: e.loaded })
      const fin = (m: Partial<Envoi>) => {
        maj(envoi.cle, m)
        actifs.current--
        lancer()
      }
      xhr.onload = () => {
        let rep: { doublon?: boolean; erreur?: string } = {}
        try {
          rep = JSON.parse(xhr.responseText)
        } catch {}
        if (xhr.status < 300) fin({ etat: rep.doublon ? 'doublon' : 'ok', charge: fichier.size })
        else fin({ etat: 'erreur', message: rep.erreur || `Erreur ${xhr.status}` })
      }
      xhr.onerror = () => fin({ etat: 'erreur', message: 'Connexion interrompue' })
      xhr.send(fichier)
    }
    if (!actifs.current && !file.current.length) void charger()
  }, [id, charger])

  const ajouter = (liste: FileList | null) => {
    if (!liste) return
    const nouveaux = Array.from(liste).map((fichier) => {
      const ok = /\.jpe?g$/i.test(fichier.name)
      const envoi: Envoi = {
        cle: `${fichier.name}-${fichier.size}-${Math.random()}`,
        nom: fichier.name,
        taille: fichier.size,
        charge: 0,
        etat: ok ? 'attente' : 'erreur',
        message: ok ? undefined : 'Pas un JPEG',
      }
      if (ok) file.current.push({ envoi, fichier })
      return envoi
    })
    setEnvois((l) => [...l.filter((e) => e.etat === 'attente' || e.etat === 'envoi'), ...nouveaux])
    setTimeout(suivant, 0)
  }

  async function basculerOfferte(p: PhotosClient, offerte: boolean) {
    setPhotos((l) => l.map((x) => (x.id === p.id ? { ...x, offerte } : x)))
    const r = await fetch(`/api/photos-clients/${p.id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      // Une photo offerte n'est plus « en supplément ».
      body: JSON.stringify(offerte ? { offerte, selectionnee: false } : { offerte }),
    })
    if (!r.ok) void charger()
  }

  if (!id) return <p style={{ margin: '1rem 0' }}>Enregistrez d’abord la galerie : vous pourrez ensuite y déposer les photos.</p>

  const total = envois.reduce((s, e) => s + e.taille, 0)
  const charge = envois.reduce((s, e) => s + (e.etat === 'erreur' ? e.taille : e.charge), 0)
  const finis = envois.filter((e) => e.etat !== 'attente' && e.etat !== 'envoi').length

  return (
    <div style={{ margin: '1.5rem 0' }}>
      <h3 style={{ marginBottom: '.5rem' }}>Photos de la séance ({photos.length})</h3>
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setSurvol(true)
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => {
          e.preventDefault()
          setSurvol(false)
          ajouter(e.dataTransfer.files)
        }}
        style={{
          border: '2px dashed var(--theme-elevation-400)',
          borderRadius: 8,
          padding: '2rem',
          textAlign: 'center',
          cursor: 'pointer',
          background: survol ? 'var(--theme-elevation-100)' : 'transparent',
        }}
      >
        <strong>Glissez vos JPEG HD ici</strong> ou cliquez pour les choisir.
        <br />
        <small>Les fichiers sont gardés tels quels (aucune perte de qualité). Les aperçus filigranés se préparent ensuite tout seuls.</small>
        <input ref={input} type="file" accept=".jpg,.jpeg,image/jpeg" multiple hidden onChange={(e) => ajouter(e.target.files)} />
      </div>

      {envois.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>
              {finis} / {envois.length} fichier(s)
            </span>
            <span>
              {(charge / 1048576).toFixed(0)} / {(total / 1048576).toFixed(0)} Mo
            </span>
          </div>
          <progress value={charge} max={total || 1} style={{ width: '100%' }} />
          <ul style={{ listStyle: 'none', padding: 0, maxHeight: 220, overflow: 'auto', fontSize: 13 }}>
            {envois.map((e) => (
              <li key={e.cle} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.nom}</span>
                <progress value={e.charge} max={e.taille || 1} style={{ width: 120 }} />
                <span style={{ width: 150 }}>
                  {{ attente: 'En attente', envoi: 'Envoi…', ok: '✓ Envoyée', doublon: 'Déjà présente', erreur: `✗ ${e.message}` }[e.etat]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {photos.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8, marginTop: '1rem' }}>
          {photos.map((p) => (
            <figure key={p.id} style={{ margin: 0, fontSize: 11 }}>
              <div style={{ aspectRatio: '1', background: 'var(--theme-elevation-100)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                {p.traitement === 'pret' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/galeries-clients/photos/${p.id}/miniature`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <span>{p.traitement === 'erreur' ? '⚠ Erreur' : 'Préparation…'}</span>
                )}
              </div>
              <figcaption style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {p.selectionnee && <span title="Choisie par le client">♥ </span>}
                {p.nomOriginal}
              </figcaption>
              <label style={{ display: 'flex', gap: 4, alignItems: 'center', cursor: 'pointer' }}>
                <input type="checkbox" checked={Boolean(p.offerte)} onChange={(e) => basculerOfferte(p, e.target.checked)} />
                Offerte
              </label>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}
