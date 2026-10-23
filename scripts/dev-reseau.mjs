#!/usr/bin/env node
/**
 * Lance le site en mode développement, accessible depuis les autres appareils de la maison
 * (téléphone, tablette, autre ordinateur) :
 *
 *   npm run dev:reseau
 *
 * Chaque modification du code s'affiche en une ou deux secondes, sans build ni redémarrage.
 *
 * Ce que fait le script :
 *  1. trouve l'adresse IP de ce poste sur le réseau local ;
 *  2. donne cette adresse au site et au back-office (au lieu de « localhost », qui sur un
 *     téléphone désigne le téléphone lui-même → page blanche dans /admin) ;
 *  3. autorise cette adresse dans Next (sinon il bloque le JavaScript du mode dev) ;
 *  4. lance « next dev » ouvert au réseau.
 *
 * Le fichier .env n'est pas modifié.
 */
import { spawn } from 'node:child_process'
import os from 'node:os'

const PORT = process.env.PORT || '3000'

// Adresse IPv4 locale (192.168.x.x, 10.x.x.x ou 172.16-31.x.x), en évitant les cartes virtuelles.
function adresseLocale() {
  const candidates = []
  for (const [nom, adresses] of Object.entries(os.networkInterfaces())) {
    for (const a of adresses || []) {
      if (a.family !== 'IPv4' || a.internal) continue
      const prive = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)
      if (!prive) continue
      const virtuelle = /docker|veth|br-|vbox|virtualbox|vmware|vethernet|wsl|hyper-v|tailscale|zerotier/i.test(nom)
      candidates.push({ adresse: a.address, score: (virtuelle ? 0 : 2) + (a.address.startsWith('192.168.') ? 1 : 0) })
    }
  }
  candidates.sort((x, y) => y.score - x.score)
  return candidates[0]?.adresse
}

const ip = process.env.DEV_IP || adresseLocale()
if (!ip) {
  console.error('\x1b[31m✖ Impossible de trouver l\'adresse de ce poste sur le réseau local.\x1b[0m')
  console.error('  Indiquez-la à la main, ex. :  DEV_IP=192.168.1.42 npm run dev:reseau')
  process.exit(1)
}

const url = `http://${ip}:${PORT}`
console.log(`
\x1b[32m✔ Site accessible sur le réseau local\x1b[0m
  Site          : ${url}
  Back-office   : ${url}/admin
  Sur ce poste  : utilisez aussi ${url} (pas localhost, sinon l'admin ne marche pas)
  Arrêter       : Ctrl+C

  Rien ne s'affiche sur le téléphone ? Autorisez Node.js / le port ${PORT} dans le pare-feu de ce poste.
`)

// Les variables passées ici l'emportent sur celles du fichier .env.
const enfant = spawn('npx', ['next', 'dev', '-H', '0.0.0.0', '-p', PORT], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    NODE_OPTIONS: [process.env.NODE_OPTIONS, '--no-deprecation'].filter(Boolean).join(' '),
    NEXT_PUBLIC_SERVER_URL: url,
    DEV_ALLOWED_ORIGINS: ip,
  },
})
enfant.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => enfant.kill(signal))
