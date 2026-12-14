#!/usr/bin/env node
// Gym-Bro: deja el dataset de ejercicios listo para empaquetar dentro del APK (sin internet).
//  1. Descarga hasaneyldrm/exercises-dataset en el commit fijado (si no está ya en .dataset/).
//  2. Valida data/exercises.json contra data/exercises.schema.json (falla el build si no cumple).
//  3. Copia imágenes y GIFs a public/img y public/gif (Vite los copia a dist/ → APK).
// Los medios son © Gym visual (https://gymvisual.com/), 180×180, ver NOTICE.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateSchema } from '../src/lib/schema-validate.js'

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
const nGif = copyDir(join(ds, 'videos'), join(root, 'public', 'gif'), '.gif')
console.log(`✓ ${nImg} imágenes y ${nGif} GIFs en public/ (van dentro del APK)`)
