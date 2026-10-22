import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="wrap section" style={{ textAlign: 'center' }}>
      <div className="stack" style={{ gap: 24, alignItems: 'center' }}>
        <p className="eyebrow">Erreur 404</p>
        <h1 className="h1">
          Cette page <em>s’est cachée.</em>
        </h1>
        <p className="lead">Elle a peut-être changé d’adresse. Revenez à l’accueil pour retrouver votre chemin.</p>
        <Link href="/" className="btn btn--primary">
          Retour à l’accueil
        </Link>
      </div>
    </section>
  )
}
