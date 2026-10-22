import Image from 'next/image'

import { Title } from './Title'

type IgMedia = {
  id: string
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'
  media_url: string
  thumbnail_url?: string
  permalink: string
  caption?: string
}

/**
 * Les 6 dernières publications Instagram.
 * Nécessite un jeton INSTAGRAM_ACCESS_TOKEN (compte professionnel ou créateur). Sans jeton, rien ne s'affiche.
 */
async function getPosts(): Promise<IgMedia[]> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN
  if (!token) return []
  try {
    const url = `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,caption&limit=6&access_token=${encodeURIComponent(token)}`
    const res = await fetch(url, { next: { revalidate: 3600 } })
    if (!res.ok) return []
    const json = (await res.json()) as { data?: IgMedia[] }
    return json.data ?? []
  } catch {
    return []
  }
}

export async function Instagram({ profileUrl }: { profileUrl?: string | null }) {
  const posts = await getPosts()
  if (!posts.length) return null
  return (
    <section className="section wrap" aria-labelledby="insta-titre" data-reveal>
      <div className="section-head">
        <Title id="insta-titre" title="Sur" em="Instagram" />
        {profileUrl && (
          <a className="btn btn--ghost" href={profileUrl} target="_blank" rel="noopener noreferrer">
            Suivre le studio
          </a>
        )}
      </div>
      <div className="insta">
        {posts.map((p) => (
          <a key={p.id} href={p.permalink} target="_blank" rel="noopener noreferrer">
            <Image
              src={p.media_type === 'VIDEO' ? (p.thumbnail_url ?? p.media_url) : p.media_url}
              alt={p.caption?.slice(0, 120) || 'Publication Instagram'}
              fill
              sizes="(max-width: 900px) 33vw, 16vw"
              unoptimized
              style={{ objectFit: 'cover' }}
            />
          </a>
        ))}
      </div>
    </section>
  )
}
