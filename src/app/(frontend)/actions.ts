'use server'

import { LIEUX, SOURCES } from '@/collections/Requests'
import { getClient, getSettings } from '@/lib/data'

export type ContactState = {
  status: 'idle' | 'ok' | 'error'
  message?: string
  errors?: Partial<Record<string, string>>
  values?: Record<string, string>
}

const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? '').trim().slice(0, max)

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function sendContact(_prev: ContactState, fd: FormData): Promise<ContactState> {
  const values = {
    firstName: text(fd, 'firstName', 80),
    lastName: text(fd, 'lastName', 80),
    email: text(fd, 'email', 160),
    phone: text(fd, 'phone', 40),
    sessionType: text(fd, 'sessionType', 80),
    wishedDate: text(fd, 'wishedDate', 40),
    place: text(fd, 'place', 60),
    source: text(fd, 'source', 60),
    message: text(fd, 'message', 4000),
  }

  // Piège à robots : ce champ est invisible pour les humains.
  if (text(fd, 'website')) return { status: 'ok' }

  const errors: Record<string, string> = {}
  if (!values.firstName) errors.firstName = 'Indiquez votre prénom.'
  if (!values.lastName) errors.lastName = 'Indiquez votre nom.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Cette adresse e-mail ne semble pas valide.'
  if (values.phone.replace(/\D/g, '').length < 9) errors.phone = 'Indiquez un numéro de téléphone.'
  if (!values.message) errors.message = 'Dites-moi qui vient à la séance.'
  if (fd.get('consent') !== 'on') errors.consent = 'Merci de cocher cette case pour que je puisse vous répondre.'
  if (Object.keys(errors).length) {
    return { status: 'error', message: 'Quelques champs sont à compléter.', errors, values }
  }

  const place = (LIEUX as readonly string[]).includes(values.place) ? values.place : undefined
  const source = (SOURCES as readonly string[]).includes(values.source) ? values.source : undefined

  try {
    const payload = await getClient()
    await payload.create({
      collection: 'requests',
      overrideAccess: true,
      data: {
        ...values,
        place: place as (typeof LIEUX)[number] | undefined,
        source: source as (typeof SOURCES)[number] | undefined,
        consent: true,
      },
    })

    const settings = await getSettings()
    const to = settings.notificationEmail || settings.email
    if (to) {
      const rows = Object.entries({
        Nom: `${values.firstName} ${values.lastName}`,
        'E-mail': values.email,
        Téléphone: values.phone,
        'Photos offertes': values.sessionType,
        'Date / terme': values.wishedDate,
        Lieu: place ?? '',
        'Nous a connus via': source ?? '',
      })
        .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#777">${k}</td><td>${escapeHtml(v)}</td></tr>`)
        .join('')
      await payload
        .sendEmail({
          to,
          replyTo: values.email,
          subject: `Nouvelle demande : ${values.sessionType || 'séance'} — ${values.firstName} ${values.lastName}`,
          html: `<table>${rows}</table><p style="white-space:pre-line">${escapeHtml(values.message)}</p>`,
        })
        .catch((err: unknown) => payload.logger.error({ err }, 'E-mail de notification non envoyé'))
    }

    // Transfert optionnel vers un autre outil (Cal, n8n, CRM…) si une adresse est configurée.
    if (process.env.CONTACT_WEBHOOK_URL) {
      await fetch(process.env.CONTACT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, place, source, consent: true, createdAt: new Date().toISOString() }),
      }).catch((err) => payload.logger.error({ err }, 'Webhook de contact en échec'))
    }

    return { status: 'ok' }
  } catch (err) {
    console.error(err)
    return {
      status: 'error',
      message: 'Oups, l’envoi n’a pas fonctionné. Réessayez dans un instant ou écrivez-moi directement par e-mail.',
      values,
    }
  }
}
