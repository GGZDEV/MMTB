import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'

import { CalButton, CalChoix, CalInline } from '@/components/CalButton'
import { ContactForm } from '@/components/ContactForm'
import { Gallery } from '@/components/Gallery'
import { Instagram } from '@/components/Instagram'
import { Photo } from '@/components/Photo'
import { Edition, BoutonEdition } from '@/components/edition/Edition'
import { PrestationCard, ThemeCard } from '@/components/Cards'
import { Title } from '@/components/Title'
import { cadrageDe } from '@/lib/cadrage'
import { getActiveTheme, getClient, getHome, getPhotos, getPrestations, getSettings, getTestimonials, getThemes } from '@/lib/data'
import { DEMO_GALLERY, galleryCategories, photosRecit, toGalleryItems } from '@/lib/gallery'
import { choixSeances } from '@/lib/reservation'
import { buildMetadata } from '@/lib/seo'
import { themeTone } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ path: '/' })
}

const HERO_SLOTS = [
  { label: '[PHOTO : maternité, contre-jour]', tone: '#3A2A21', cls: 'mosaic__tall arch-top', center: true, ratio: 0.8 },
  { label: '[PHOTO : smash the cake]', tone: '#4A3427', cls: 'mosaic__short', labelColor: '#E2D5C6', ratio: 1.6 },
  { label: '[PHOTO : naissance]', tone: '#2C211B', cls: 'mosaic__short', ratio: 1.6 },
  { label: '[PHOTO : enfant / bain de lait]', tone: '#33261F', cls: 'mosaic__tall arch-bottom', center: true, ratio: 0.8 },
]

const DEFAULT_STEPS = [
  {
    title: 'On en parle',
    text: 'Un échange pour faire connaissance, choisir la séance, la date et les tenues. Je vous envoie un petit guide de préparation.',
  },
  {
    title: 'La séance',
    text: 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses : c’est l’enfant qui donne le tempo.',
  },
  {
    title: 'Vos images',
    text: 'Une galerie privée en ligne sous [DÉLAI], avec tirages et albums en option pour les garder à portée de main.',
  },
]

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function HomePage({ searchParams }: PageProps) {
  const [home, settings, active, prestations, allPrestations, themes, featured, photos, testimonials] = await Promise.all([
    getHome(),
    getSettings(),
    getActiveTheme(),
    getPrestations(true),
    getPrestations(),
    getThemes(),
    getPhotos(true),
    getPhotos(),
    getTestimonials(),
  ])

  // Mode édition des photos : réservé aux comptes connectés au back-office (adresse « /?edition »).
  const { user } = await (await getClient()).auth({ headers: await headers() }).catch(() => ({ user: null }))
  const connecte = Boolean(user)
  const edition = connecte && (await searchParams).edition !== undefined
  const cadrages = home.cadrages
  const cad = (cle: string) => cadrageDe(cadrages, cle)
  const emplacement = (cle: string) => (edition ? cle : undefined)

  const heroImages = home.heroImages ?? []
  const steps = home.steps?.length ? home.steps : DEFAULT_STEPS
  // En mode édition, les cadres vides restent affichés (jusqu'à 6) pour pouvoir y mettre une photo.
  const featuredItems = toGalleryItems(featured, cadrages, edition)
  const galleryItems = edition
    ? [...featuredItems, ...DEMO_GALLERY.slice(featuredItems.length).map((d, i) => ({ ...d, slot: `accueil-galerie-${featuredItems.length + i}` }))]
    : featured.length
      ? featuredItems
      : DEMO_GALLERY
  // Photos du récit « Comment se passe une séance » : une même séance si possible, de préférence
  // des photos qui ne sont pas déjà dans la galerie juste au-dessus.
  const recit = photosRecit(photos)
  const categories = featured.length
    ? galleryCategories(galleryItems, allPrestations)
    : [...allPrestations.map((p) => p.title), 'Saisonnier']
  const firstName = settings.firstName || '[PRÉNOM]'
  const accent = settings.accent || '#E8B48A'
  const calOrigin = (settings.calOrigin || 'https://app.cal.com').replace(/\/+$/, '')
  const calLink = settings.calLink?.trim().replace(/^\/+/, '')
  const calDisplay = settings.calDisplay || 'inline'
  // Séances à choisir avant l'agenda (prestations / séances à thème avec un événement Cal).
  const seances = choixSeances(allPrestations, themes)
  const seanceDemandee = (await searchParams).seance
  const calIntegre = calDisplay === 'inline' && (seances.length > 0 || Boolean(calLink))
  const tone = active ? themeTone(active.title) : null

  const aboutText =
    home.aboutText ||
    `Basée à ${settings.city || '[VILLE]'}, je me déplace dans un rayon de ${settings.radiusKm ?? '[X]'} km et j’accueille chaque famille dans un cadre calme et chaleureux.`

  return (
    <>
      {/* Héros */}
      <section className="hero wrap" aria-labelledby="hero-titre">
        <div className="hero__text">
          <Title as="h1" className="h1" id="hero-titre" title={home.heroTitle} em={home.heroTitleEm} accent />
          {home.heroText && <p className="lead">{home.heroText}</p>}
          <div className="btn-row">
            <Link href="#contact" className="btn btn--primary">
              Réserver une séance
            </Link>
            <Link href="/galerie" className="btn btn--ghost">
              Voir la galerie
            </Link>
          </div>
        </div>
        <div className="mosaic">
          {[0, 2].map((col) => (
            <div className="mosaic__col" key={col}>
              {[col, col + 1].map((i) => {
                const slot = HERO_SLOTS[i]
                return (
                  <Photo
                    key={i}
                    media={heroImages[i]?.image}
                    placeholder={slot.label}
                    tone={slot.tone}
                    labelColor={slot.labelColor}
                    className={slot.cls}
                    align={slot.center ? 'center' : 'start'}
                    sizes="(max-width: 760px) 50vw, 25vw"
                    ratio={slot.ratio}
                    priority
                    cadrage={cad(`hero-${i}`)}
                    slot={emplacement(`hero-${i}`)}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </section>

      {/* Séance saisonnière en cours (affichée automatiquement selon les dates) */}
      {active && tone && (
        <section id="saison" className="season-block wrap" aria-labelledby="saison-titre" data-reveal>
          <div className="season-card" style={{ background: tone.bg, border: `1px solid ${tone.border}` }}>
            <Photo media={active.image} placeholder={`[PHOTO : ${active.title}]`} tone={tone.tone} labelColor="#E2D5C6" sizes="(max-width: 900px) 100vw, 50vw" cadrage={cad(`themes-${active.id}`)} slot={emplacement(`themes-${active.id}`)} />
            <div className="season-card__body">
              <Title id="saison-titre" title={active.headline || active.title} em={active.headlineEm} />
              <p style={{ margin: 0 }}>En ce moment, places limitées : {active.datesLabel || '[DATES]'}</p>
              {(active.promoText || active.excerpt) && (
                <p className="lead" style={{ fontSize: 17 }}>
                  {active.promoText || active.excerpt}
                </p>
              )}
              {!!active.details?.length && (
                <ul className="ticks">
                  {active.details.map((d) => (
                    <li key={d.id}>{d.item}</li>
                  ))}
                </ul>
              )}
              <div className="btn-row season-card__actions" style={{ alignItems: 'center', gap: 20, paddingTop: 6 }}>
                <Link href="#contact" className="btn btn--primary">
                  Réserver un créneau
                </Link>
                <span style={{ fontSize: 15 }}>{active.priceLabel || '[TARIF]'} la séance</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Prestations */}
      <section id="prestations" className="band" aria-labelledby="prestations-titre">
        <div className="wrap section" data-reveal>
          <div className="section-head">
            <Title id="prestations-titre" title={home.prestations?.title} em={home.prestations?.titleEm} />
            {home.prestations?.text && <p>{home.prestations.text}</p>}
          </div>
          <div className="grid-cards">
            {prestations.map((p, i) => (
              <PrestationCard key={p.id} prestation={p} index={i} cadrage={cad(`prestations-${p.id}`)} slot={emplacement(`prestations-${p.id}`)} />
            ))}
          </div>
        </div>
      </section>

      {/* Séances à thème */}
      <section id="themes" className="wrap section" aria-labelledby="themes-titre" data-reveal>
        <div className="section-head">
          <Title id="themes-titre" title={home.themes?.title} em={home.themes?.titleEm} />
          {home.themes?.text && <p style={{ maxWidth: '28rem' }}>{home.themes.text}</p>}
        </div>
        <div className="grid-cards">
          {themes.map((t, i) => (
            <ThemeCard key={t.id} theme={t} index={i} cadrage={cad(`themes-${t.id}`)} slot={emplacement(`themes-${t.id}`)} />
          ))}
          {home.custom?.show !== false && (
            <article className="idea-card">
              <svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <Title as="h3" className="h3" title="Votre idée," em="sur devis" />
              {home.custom?.text && <p>{home.custom.text}</p>}
              <Link href="#contact" className="btn btn--ghost btn--sm">
                Demander un devis
              </Link>
            </article>
          )}
        </div>
      </section>

      {/* Galerie */}
      <section id="galerie" className="band" aria-labelledby="galerie-titre">
        <div className="wrap section" data-reveal>
          <Gallery items={galleryItems} categories={categories} heading="Galerie" headingId="galerie-titre" />
          <div className="gallery-more">
            <Link href="/galerie" className="btn btn--ghost">
              Voir toute la galerie
            </Link>
          </div>
        </div>
      </section>

      {/* Une séance, racontée avec de vraies photos du studio */}
      <section id="seance" className="wrap section" aria-labelledby="seance-titre" data-reveal>
        <div className="recit">
          <figure className="recit__photos">
            {[0, 1].map((i) => (
              <Photo
                key={i}
                media={recit.photos[i]?.image}
                placeholder={i === 0 ? '[PHOTO : pendant une séance]' : '[PHOTO : l’image livrée]'}
                tone={i === 0 ? '#3A2A21' : '#4A3427'}
                sizes={i === 0 ? '(max-width: 900px) 60vw, 34vw' : '(max-width: 900px) 40vw, 22vw'}
                ratio={i === 0 ? 0.75 : 0.8}
              />
            ))}
            {recit.seance && <figcaption>Photos de séance : {recit.seance}</figcaption>}
          </figure>
          <div className="recit__texte">
            <Title id="seance-titre" title="Comment se passe" em="une séance" className="h2" />
            {steps.map((s, i) => (
              <p key={i}>
                <strong>{s.title.replace(/[.\s]+$/, '')}.</strong> {s.text}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Avis */}
      {testimonials.length > 0 && (
        <section className="wrap" aria-labelledby="avis-titre" style={{ paddingBottom: 'var(--sec-y)' }} data-reveal>
          <div className="section-head">
            <Title id="avis-titre" title="Ils m’ont fait" em="confiance" />
          </div>
          <div className="quotes">
            {testimonials.map((t) => (
              <figure className="quote" key={t.id}>
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  {t.author}
                  {t.session && <span>{t.session}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* À propos */}
      <section id="apropos" className="band" aria-labelledby="apropos-titre">
        <div className="wrap section about" data-reveal>
          <Photo media={home.aboutPhoto} placeholder="[PORTRAIT DE LA PHOTOGRAPHE]" align="center" sizes="(max-width: 900px) 100vw, 50vw" cadrage={cad('about')} slot={emplacement('about')} />
          <div className="about__text">
            <h2 className="h2" id="apropos-titre">
              Bonjour, moi c’est {firstName}.
            </h2>
            {home.aboutLead && <p className="lead">{home.aboutLead}</p>}
            <p className="muted">{aboutText}</p>
          </div>
        </div>
      </section>

      <Instagram profileUrl={settings.instagram} />

      {/* Contact */}
      <section id="contact" className="section" style={{ paddingLeft: 'var(--pad-x)', paddingRight: 'var(--pad-x)' }} aria-labelledby="contact-titre">
        <div className={`contact-card${calIntegre ? ' contact-card--cal' : ''}`} data-reveal data-ancre-cible>
          <div className="contact-intro">
            <Title id="contact-titre" title="Réservons" em="votre séance" />
            {home.contactText && <p>{home.contactText}</p>}
            <div className="contact-details">
              <a href={settings.email ? `mailto:${settings.email}` : '#contact'}>{settings.email || '[EMAIL]'}</a>
              {settings.phone ? <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a> : <span>[TÉLÉPHONE]</span>}
              <span>{settings.address ? `${settings.address}, ${settings.postalCode ?? ''} ${settings.city ?? ''}` : '[ADRESSE DU STUDIO]'}</span>
            </div>
            {calLink && calDisplay === 'button' && (
              <div className="cal-box">
                <p>Vous savez déjà ce que vous voulez ?</p>
                <CalButton origin={calOrigin} link={calLink} accent={accent} label={settings.calButtonLabel || 'Choisir un créneau en ligne'} />
              </div>
            )}
          </div>
          {calIntegre && seances.length > 0 ? (
            <CalChoix origin={calOrigin} accent={accent} choix={seances} initial={typeof seanceDemandee === 'string' ? seanceDemandee : undefined} />
          ) : calIntegre && calLink ? (
            <CalInline origin={calOrigin} link={calLink} accent={accent} />
          ) : (
            <ContactForm
              successMessage={home.successMessage || 'Merci ! Votre demande est bien partie.'}
              privacyHref="/confidentialite"
            />
          )}
        </div>
      </section>

      {edition ? <Edition /> : connecte ? <BoutonEdition /> : null}
    </>
  )
}
