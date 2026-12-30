import Image from 'next/image'

/** Le logo rond du studio, suivi du nom en toutes lettres. */
export function LogoMark({ src, size }: { src: string; size: number }) {
  return <Image src={src} alt="" width={size} height={size} className="logo__mark" priority unoptimized={src.endsWith('.svg')} />
}

export function LogoContent({ src, size }: { src: string; size: number }) {
  return (
    <>
      <LogoMark src={src} size={size} />
      <span className="logo__text">
        Montre moi <em>ta bouille !</em>
      </span>
    </>
  )
}
