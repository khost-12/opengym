#!/usr/bin/env node
// Gym-Bro: deja el dataset de ejercicios listo para empaquetar dentro del APK (sin internet).
//  1. Descarga hasaneyldrm/exercises-dataset en el commit fijado (si no está ya en .dataset/).
//  2. Valida data/exercises.json contra data/exercises.schema.json (falla el build si no cumple).
//  3. Copia imágenes y GIFs a public/img y public/gif (Vite los copia a dist/ → APK).
// Los medios son © Gym visual (https://gymvisual.com/), 180×180, ver NOTICE.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, statSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateSchema } from '../src/lib/schema-validate.js'
import { webpName } from '../src/lib/media-name.js'

const COMMIT = '7455efae41b330c265e7cd4b78dfa848e7ce5ebd'
const REPO = 'https://github.com/hasaneyldrm/exercises-dataset'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ds = process.env.DATASET_DIR || join(root, '.dataset')

if (!existsSync(join(ds, 'data', 'exercises.json'))) {
  console.log('Descargando dataset de ejercicios (~150 MB, una sola vez)…')
  mkdirSync(ds, { recursive: true })
  const git = (...a) => execFileSync('git', a, { cwd: ds, stdio: 'inherit' })
  git('init', '-q'); git('remote', 'add', 'origin', REPO)
  git('fetch', '-q', '--depth', '1', 'origin', COMMIT); git('checkout', '-q', 'FETCH_HEAD')
}

const data = JSON.parse(readFileSync(join(ds, 'data', 'exercises.json'), 'utf8'))
const schema = JSON.parse(readFileSync(join(ds, 'data', 'exercises.schema.json'), 'utf8'))
const errors = validateSchema(schema, data)
if (errors.length) {
  console.error('✗ exercises.json no cumple el schema:\n  ' + errors.join('\n  '))
  process.exit(1)
}
console.log(`✓ exercises.json válido (${data.length} ejercicios)`)

const copyDir = (from, to, ext) => {
  mkdirSync(to, { recursive: true })
  let n = 0
  for (const f of readdirSync(from)) {
    if (!f.endsWith(ext)) continue
    const dst = join(to, f)
    if (existsSync(dst) && statSync(dst).size === statSync(join(from, f)).size) { n++; continue }
    copyFileSync(join(from, f), dst); n++
  }
  return n
}
const nImg = copyDir(join(ds, 'images'), join(root, 'public', 'img'), '.jpg')

// Animaciones: GIF → WebP animado (misma resolución 180×180, ~70 % menos de peso). Se
// convierte una sola vez; si el .webp ya existe se saltea. GYMBRO_GIF=1 deja los GIF originales.
const gifDir = join(root, 'public', 'gif')
mkdirSync(gifDir, { recursive: true })
const gifs = readdirSync(join(ds, 'videos')).filter(f => f.endsWith('.gif'))
if (process.env.GYMBRO_GIF === '1') {
  copyDir(join(ds, 'videos'), gifDir, '.gif')
  console.log(`✓ ${nImg} imágenes y ${gifs.length} GIFs originales en public/`)
} else {
  for (const f of readdirSync(gifDir)) if (f.endsWith('.gif')) rmSync(join(gifDir, f))
  const sharp = (await import('sharp')).default
  sharp.concurrency(1)
  const todo = gifs.filter(f => !existsSync(join(gifDir, webpName(f))))
  let done = 0
  const worker = async () => {
    while (todo.length) {
      const f = todo.pop()
      await sharp(join(ds, 'videos', f), { animated: true })
        .webp({ quality: 60, effort: 4, smartSubsample: true })
        .toFile(join(gifDir, webpName(f)))
      if (++done % 200 === 0) console.log(`  … ${done} animaciones convertidas`)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  const mb = readdirSync(gifDir).reduce((n, f) => n + statSync(join(gifDir, f)).size, 0) / 1e6
  console.log(`✓ ${nImg} imágenes y ${gifs.length} animaciones WebP (${mb.toFixed(0)} MB) en public/`)
}
