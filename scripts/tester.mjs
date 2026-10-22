#!/usr/bin/env node
/**
 * Lance le site en local pour tester la dernière version, en une seule commande :
 *
 *   npm run tester                  → récupère la dernière version de « main » et lance le site
 *   npm run tester -- --reset       → idem, mais repart d'un contenu de démonstration tout neuf
 *   npm run tester -- ma-branche    → teste une autre branche que « main »
 *
 * Ce que fait le script :
 *  1. récupère la dernière version du code sur GitHub ;
 *  2. installe les dépendances ;
 *  3. crée le fichier .env s'il n'existe pas (clé secrète + compte admin de test) ;
 *  4. remplit le site avec le contenu de démonstration si la base est vide (ou avec --reset) ;
 *  5. démarre le site sur http://localhost:3000 (Ctrl+C pour arrêter).
 *
 * Fonctionne sous Windows, macOS et Linux.
 */
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)

const args = process.argv.slice(2)
const reset = args.includes('--reset')
const branch = args.find((a) => !a.startsWith('--')) || 'main'

const ADMIN_EMAIL = 'admin@bouille.local'
const ADMIN_PASSWORD = 'bouille1234'

const step = (msg) => console.log(`\n\x1b[36m▶ ${msg}\x1b[0m`)
const warn = (msg) => console.log(`\x1b[33m⚠ ${msg}\x1b[0m`)

function run(cmd, { allowFail = false } = {}) {
  const res = spawnSync(cmd, { stdio: 'inherit', shell: true })
  if (res.status !== 0 && !allowFail) {
    console.error(`\n\x1b[31m✖ La commande a échoué : ${cmd}\x1b[0m`)
    process.exit(res.status ?? 1)
  }
  return res.status === 0
}

// 1. Code à jour
step(`Récupération de la dernière version (branche ${branch})`)
// « npm install » retouche parfois package-lock.json : ce n'est pas une vraie modification, on l'annule.
spawnSync('git checkout -- package-lock.json', { shell: true, stdio: 'ignore' })
const dirty = spawnSync('git status --porcelain --untracked-files=no', { shell: true, encoding: 'utf8' }).stdout.trim()
if (dirty) {
  warn('Des fichiers ont été modifiés à la main sur ce poste : mise à jour du code ignorée.')
  warn('Pour repartir de la version GitHub : git stash   (ou git checkout -- .)')
} else {
  run(`git fetch origin ${branch}`, { allowFail: true })
  run(`git checkout ${branch}`, { allowFail: true })
  run(`git pull --ff-only origin ${branch}`, { allowFail: true })
}

// 2. Dépendances
step('Installation des dépendances')
run('npm install --no-audit --no-fund')

// 3. Fichier .env
const envPath = path.join(root, '.env')
if (!fs.existsSync(envPath)) {
  step('Création du fichier .env')
  fs.copyFileSync(path.join(root, '.env.example'), envPath)
}
let env = fs.readFileSync(envPath, 'utf8')
const setIfEmpty = (key, value) => {
  const re = new RegExp(`^${key}=(.*)$`, 'm')
  const m = env.match(re)
  if (!m) env += `\n${key}=${value}\n`
  else if (!m[1].trim()) env = env.replace(re, `${key}=${value}`)
}
setIfEmpty('PAYLOAD_SECRET', crypto.randomBytes(32).toString('hex'))
setIfEmpty('NEXT_PUBLIC_SERVER_URL', 'http://localhost:3000')
setIfEmpty('SEED_ADMIN_EMAIL', ADMIN_EMAIL)
setIfEmpty('SEED_ADMIN_PASSWORD', ADMIN_PASSWORD)
// En local, l'adresse publique doit être localhost (sinon les liens partent vers le vrai site).
env = env.replace(/^NEXT_PUBLIC_SERVER_URL=https:\/\/montremoitabouille\.com\s*$/m, 'NEXT_PUBLIC_SERVER_URL=http://localhost:3000')
fs.writeFileSync(envPath, env)

const read = (key) => env.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1]?.trim()
const dbUrl = read('DATABASE_URL') || 'file:./data/payload.db'
const dbFile = dbUrl.startsWith('file:') ? path.resolve(root, dbUrl.slice('file:'.length)) : null

// 4. Contenu de démonstration
if (reset && dbFile) {
  step('Remise à zéro de la base locale')
  fs.rmSync(dbFile, { force: true })
  fs.rmSync(path.join(root, 'media'), { recursive: true, force: true })
}
if (!dbFile || !fs.existsSync(dbFile)) {
  step('Remplissage avec le contenu de démonstration')
  run('npm run seed')
}

// 5. Démarrage
console.log(`
\x1b[32m✔ Prêt !\x1b[0m
  Site          : http://localhost:3000
  Back-office   : http://localhost:3000/admin
  Compte admin  : ${read('SEED_ADMIN_EMAIL')} / ${read('SEED_ADMIN_PASSWORD')}
  Arrêter       : Ctrl+C
`)
run('npm run dev', { allowFail: true })
