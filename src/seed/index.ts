/**
 * Remplit une base vide avec le contenu de la maquette (textes de démonstration et photos factices).
 * Lancer : npm run seed   (⚠ efface prestations, thèmes, galerie, avis et pages simples existants)
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'
import sharp from 'sharp'

type Node = { type: string; version: number; [k: string]: unknown }

const textNode = (text: string, format = 0): Node => ({ type: 'text', text, format, version: 1, detail: 0, mode: 'normal', style: '' })
const para = (text: string): Node => ({
  type: 'paragraph',
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  textFormat: 0,
  textStyle: '',
  children: [textNode(text)],
})
const heading = (text: string, tag: 'h2' | 'h3' = 'h2'): Node => ({
  type: 'heading',
  tag,
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  children: [textNode(text)],
})
/** Texte riche : chaîne commençant par « ## » = intertitre, sinon paragraphe. */
const rich = (...blocks: string[]) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    children: blocks.map((b) => (b.startsWith('## ') ? heading(b.slice(3)) : para(b))),
  },
})

/** Image factice teintée, avec son étiquette, pour tester la galerie avant d'avoir les vraies photos. */
async function placeholderImage(label: string, tone: string, w: number, h: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="${tone}"/>
    <circle cx="${w * 0.72}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.22}" fill="#ffffff" fill-opacity="0.04"/>
    <text x="40" y="${h - 48}" font-family="Arial, sans-serif" font-size="${Math.round(w / 34)}" letter-spacing="3" fill="#C2AA96">${label}</text>
  </svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer()
}

const PRESTATIONS = [
  {
    title: 'Grossesse',
    excerpt: 'Entre le 7e et le 8e mois, au studio ou en extérieur à l’heure dorée.',
    intro: 'Le ventre rond ne dure que quelques semaines. On le célèbre en douceur, seule, en couple ou avec les aînés.',
    duration: '[DURÉE]',
    location: 'Studio ou extérieur',
  },
  {
    title: 'Naissance',
    excerpt: 'Dans les premiers jours, quand bébé dort encore beaucoup et se blottit.',
    intro: 'Idéalement entre 5 et 15 jours : bébé dort profondément et se laisse installer en douceur, dans un studio chauffé.',
    duration: '[DURÉE]',
    location: 'Studio ou à domicile',
  },
  {
    title: 'Bébé',
    excerpt: 'Premier sourire, tenue assise, quatre pattes : les étapes de la première année.',
    intro: 'Les étapes de la première année passent à toute vitesse. Une séance à 3, 6 ou 9 mois pour s’en souvenir.',
    duration: '[DURÉE]',
    location: 'Studio',
  },
  {
    title: 'Enfant',
    excerpt: 'Des portraits qui leur ressemblent, entre jeux, fous rires et vraies bouilles.',
    intro: 'Pas de « souris » forcé : on joue, on rit, et je saisis les vraies expressions.',
    duration: '[DURÉE]',
    location: 'Studio ou extérieur',
  },
  {
    title: 'Bain de lait',
    excerpt: 'Un bain lacté et fleuri, pour la future maman ou pour l’enfant. Doux et lumineux.',
    intro: 'Un bain lacté parsemé de fleurs, pour des images très douces et lumineuses.',
    duration: '[DURÉE]',
    location: 'Studio',
  },
  {
    title: 'Smash the cake',
    excerpt: 'Un gâteau, un décor et un bébé qui fête ses 1 an : on garde le tablier, pas la pression.',
    intro: 'Pour les 1 an : un décor, un gâteau à écraser, puis un petit bain pour finir tout propre.',
    duration: '[DURÉE]',
    location: 'Studio',
  },
]

async function seed() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`🌱 ${m}`)

  for (const collection of ['photos', 'testimonials', 'pages', 'prestations', 'themes'] as const) {
    await payload.delete({ collection, where: { id: { exists: true } } })
  }
  await payload.delete({ collection: 'media', where: { alt: { contains: '[Photo factice]' } } })

  // Compte de développement (identifiants lus dans .env, jamais en dur).
  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  if (email && password) {
    const existing = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
    if (!existing.docs.length) {
      await payload.create({ collection: 'users', data: { email, password, name: 'Admin' } })
      log(`compte ${email} créé`)
    }
  }

  log('prestations')
  const prestations = []
  for (const p of PRESTATIONS) {
    prestations.push(
      await payload.create({
        collection: 'prestations',
        data: {
          ...p,
          priceLabel: '[TARIF]',
          photosCount: '[NOMBRE] photos retouchées',
          showOnHome: true,
          included: [{ item: 'Échange de préparation et guide des tenues' }, { item: 'Accessoires et tenues fournis' }, { item: 'Galerie privée en ligne' }],
          body: rich(
            '## Comment ça se passe',
            '[Décrivez ici le déroulé de la séance : accueil, durée, ce qu’il faut apporter, ce qui est fourni.]',
            '## Après la séance',
            '[Délai de livraison, nombre d’images, options de tirages et d’albums.]',
          ),
        },
      }),
    )
  }

  log('séances à thème')
  const year = new Date().getFullYear()
  const noel = await payload.create({
    collection: 'themes',
    data: {
      title: 'Noël',
      period: 'Novembre – décembre',
      excerpt: 'Lumières, plaids et sapin au studio : la photo parfaite pour la carte de vœux.',
      promoStart: `${year}-11-10`,
      promoEnd: `${year}-12-20`,
      bannerText: 'Mini-séances de Noël ouvertes',
      headline: 'Les mini-séances',
      headlineEm: 'de Noël',
      promoText: 'Un décor tout doux au studio — sapin, guirlandes et plaids — pour une photo de famille ou la carte de vœux de l’année.',
      datesLabel: '[DATES]',
      priceLabel: '[TARIF]',
      details: [
        { item: 'Séance de [DURÉE] · [NOMBRE] photos retouchées' },
        { item: 'Décor et accessoires fournis' },
        { item: 'Ouvert aux enfants, fratries et familles' },
      ],
      body: rich('[Présentez le décor de cette année, les dates et le déroulé de la mini-séance.]'),
    },
  })
  const foret = await payload.create({
    collection: 'themes',
    data: {
      title: 'Sortie en forêt',
      period: 'Automne',
      excerpt: 'Feuilles dorées, bottes et lumière douce de fin de journée, en famille ou en solo.',
      promoStart: `${year}-10-01`,
      promoEnd: `${year}-11-09`,
      bannerText: 'Séances « Sortie en forêt » ouvertes',
      headline: 'Une balade',
      headlineEm: 'en forêt',
      promoText: 'Feuilles dorées, bottes et lumière de fin de journée : une séance nature en famille, au rythme des enfants.',
      datesLabel: '[DATES]',
      priceLabel: '[TARIF]',
      details: [
        { item: 'Séance de [DURÉE] · [NOMBRE] photos retouchées' },
        { item: 'Lieu de rendez-vous communiqué à la réservation' },
        { item: 'Ouvert aux enfants, fratries et familles' },
      ],
      body: rich('[Présentez le lieu, la meilleure heure et ce qu’il faut prévoir (bottes, tenues).]'),
    },
  })

  // Démo du choix de séance avant l'agenda Cal (« Réservons votre séance »)
  await payload.update({ collection: 'themes', id: noel.id, data: { calEvent: 'mmtb/seance-photos-noel' } })
  await payload.update({ collection: 'prestations', id: prestations[1].id, data: { calEvent: 'mmtb/test-creneaux-janvier' } })

  log('photos factices de la galerie')
  const plan: { label: string; tone: string; prestation?: number; theme?: number; tall?: boolean; featured?: boolean }[] = [
    { label: 'GROSSESSE', tone: '#3A2A21', prestation: prestations[0].id, tall: true, featured: true },
    { label: 'NAISSANCE', tone: '#2C211B', prestation: prestations[1].id, featured: true },
    { label: 'BAIN DE LAIT', tone: '#4A3427', prestation: prestations[4].id, tall: true, featured: true },
    { label: 'SMASH THE CAKE', tone: '#33261F', prestation: prestations[5].id, featured: true },
    { label: 'ENFANT EN FORÊT', tone: '#402E24', theme: foret.id, featured: true },
    { label: 'BÉBÉ', tone: '#2C211B', prestation: prestations[2].id, featured: true },
    { label: 'NAISSANCE', tone: '#33261F', prestation: prestations[1].id, tall: true },
    { label: 'ENFANT', tone: '#3A2A21', prestation: prestations[3].id },
    { label: 'NOËL', tone: '#4A2B26', theme: noel.id },
    { label: 'GROSSESSE', tone: '#402E24', prestation: prestations[0].id },
    { label: 'BÉBÉ', tone: '#4A3427', prestation: prestations[2].id, tall: true },
    { label: 'ENFANT', tone: '#2C211B', prestation: prestations[3].id },
  ]
  for (const [i, item] of plan.entries()) {
    const portrait = item.tall
    const buffer = await placeholderImage(`[PHOTO — ${item.label}]`, item.tone, portrait ? 1200 : 1600, portrait ? 1600 : 1100)
    const media = await payload.create({
      collection: 'media',
      data: { alt: `[Photo factice] ${item.label.toLowerCase()}` },
      file: { data: buffer, mimetype: 'image/jpeg', name: `factice-${i + 1}.jpg`, size: buffer.length },
    })
    await payload.create({
      collection: 'photos',
      data: {
        image: media.id,
        caption: item.label.charAt(0) + item.label.slice(1).toLowerCase(),
        prestation: item.prestation,
        theme: item.theme,
        tall: Boolean(item.tall),
        featured: Boolean(item.featured),
      },
    })
  }

  log('avis')
  for (const n of [1, 2, 3]) {
    await payload.create({
      collection: 'testimonials',
      data: { quote: `[Avis client n°${n} — à remplacer par un vrai témoignage.]`, author: '[Prénom], [ville]', session: '[Type de séance]' },
    })
  }

  log('pages légales')
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Mentions légales',
      body: rich(
        '## Éditeur du site',
        '[Nom et prénom] — [Statut : micro-entreprise…] — SIRET [NUMÉRO] — [Adresse] — [E-mail] — [Téléphone].',
        '## Hébergement',
        'OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.',
        '## Propriété intellectuelle',
        'Toutes les photographies de ce site sont protégées par le droit d’auteur. Toute reproduction sans autorisation écrite est interdite.',
      ),
    },
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Conditions générales de vente',
      slug: 'cgv',
      body: rich(
        '## Réservation et acompte',
        '[Montant de l’acompte, modalités de paiement.]',
        '## Report et annulation',
        '[Conditions de report, notamment pour les séances naissance dont la date dépend de l’arrivée de bébé.]',
        '## Livraison des images',
        '[Délai, format, durée de mise à disposition de la galerie.]',
        '## Droit à l’image',
        '[Conditions d’utilisation des photos par la photographe (portfolio, réseaux sociaux) et accord des parents.]',
      ),
    },
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: 'Politique de confidentialité',
      slug: 'confidentialite',
      body: rich(
        '## Données collectées',
        'Le formulaire de contact recueille vos nom, prénom, e-mail, téléphone et les informations sur la séance souhaitée. Elles servent uniquement à répondre à votre demande et à organiser la séance.',
        '## Durée de conservation',
        '[Ex. : 3 ans après le dernier contact.]',
        '## Vos droits',
        'Vous pouvez demander l’accès, la rectification ou la suppression de vos données en écrivant à [E-MAIL].',
        '## Mesure d’audience',
        'Ce site utilise un outil de statistiques sans cookies, qui ne permet pas de vous identifier.',
      ),
    },
  })

  log('page d’accueil, FAQ et réglages')
  await payload.updateGlobal({
    slug: 'home',
    data: {
      steps: [
        { title: 'On en parle', text: 'Un échange pour faire connaissance, choisir la séance, la date et les tenues. Je vous envoie un petit guide de préparation.' },
        { title: 'La séance', text: 'Au studio chauffé, chez vous ou en extérieur. On prend le temps des câlins et des pauses — c’est l’enfant qui donne le tempo.' },
        { title: 'Vos images', text: 'Une galerie privée en ligne sous [DÉLAI], avec tirages et albums en option pour les garder à portée de main.' },
      ],
    },
  })
  await payload.updateGlobal({
    slug: 'faq',
    data: {
      items: [
        { question: 'Quand réserver une séance naissance ?', answer: 'Pendant la grossesse, idéalement au 2e trimestre. On fixe une date estimée et on l’ajuste à l’arrivée de bébé.' },
        { question: 'Que faut-il prévoir comme tenues ?', answer: '[Votre réponse : couleurs conseillées, tenues fournies au studio…]' },
        { question: 'Combien de temps dure une séance ?', answer: '[Votre réponse selon le type de séance.]' },
        { question: 'Quand recevrons-nous les photos ?', answer: '[Votre délai de livraison.]' },
        { question: 'Peut-on venir avec les frères et sœurs ?', answer: '[Votre réponse.]' },
      ],
    },
  })
  await payload.updateGlobal({
    slug: 'settings',
    data: { firstName: '[PRÉNOM]', city: '[VILLE]', email: 'contact@montremoitabouille.com', accent: '#E8B48A', calOrigin: 'https://cal.ggz.ovh', calLink: 'mmtb/seance-photos-noel', calDisplay: 'inline' },
  })

  log('terminé ✔')
  process.exit(0)
}

await seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
