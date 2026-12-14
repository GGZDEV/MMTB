/* eslint-disable @next/next/no-img-element */
/** Logo du studio sur la page de connexion du back-office. */
export function LogoConnexion() {
  return (
    <div className="mmtb-marque">
      <img src="/logo.png" alt="" width={96} height={96} />
      <span>Montre moi ta bouille !</span>
    </div>
  )
}

/** Petite icône en haut du menu du back-office. */
export function IconeMenu() {
  return <img src="/logo.png" alt="Montre moi ta bouille !" width={32} height={32} className="mmtb-icone" />
}
