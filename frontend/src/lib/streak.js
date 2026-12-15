// Gym-Bro — racha de días entrenando seguido.
// Cuenta los días entrenados consecutivos hacia atrás desde hoy. Un día sin entreno corta la
// racha, salvo que sea:
//  · hoy (todavía estás a tiempo de ir),
//  · un día de descanso del plan semanal (no tiene rutina asignada), o
//  · si no tenés plan armado: hasta MAX_GAP días seguidos de descanso.
import { effectiveRoutineId } from './history.js'

export const MAX_GAP = 2
const DAY = 864e5
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const noon = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x }
const norm = S => ({ dayPlan: {}, week: {}, routines: [], workouts: [], ...S })

const hasPlan = S => Object.values(S.week || {}).some(Boolean)
const isPlannedRest = (S, d) => hasPlan(S) && !effectiveRoutineId(S, d)

// Estado de cada día: 'done' | 'rest' (descanso que no corta) | 'miss' | 'today'
export function dayStatus(S, d, todayIso, done) {
  if (done.has(d)) return 'done'
  if (d === todayIso) return 'today'
  if (isPlannedRest(S, d)) return 'rest'
  return 'miss'
}

export function currentStreak(S0, today = new Date()) {
  const S = norm(S0)
  const done = new Set(S.workouts.map(w => w.d))
  if (!done.size) return 0
  const tIso = iso(noon(today))
  const first = [...done].sort()[0]
  let n = 0, gap = 0
  const cur = noon(today)
  for (let i = 0; i < 3660; i++) {
    const d = iso(cur)
    const st = dayStatus(S, d, tIso, done)
    if (st === 'done') { n++; gap = 0 }
    else if (st === 'today' || st === 'rest') { /* no corta */ }
    else if (!hasPlan(S) && ++gap <= MAX_GAP) { /* margen sin plan */ }
    else break
    cur.setTime(cur.getTime() - DAY)
    if (d < first) break
  }
  return n
}

// Mejor racha histórica (misma regla, recorriendo desde el primer entreno).
export function bestStreak(S0, today = new Date()) {
  const S = norm(S0)
  const done = new Set(S.workouts.map(w => w.d))
  if (!done.size) return 0
  const first = [...done].sort()[0]
  const cur = noon(new Date(first + 'T12:00:00'))
  const end = noon(today).getTime()
  const tIso = iso(noon(today))
  let best = 0, n = 0, gap = 0
  while (cur.getTime() <= end) {
    const d = iso(cur)
    const st = dayStatus(S, d, tIso, done)
    if (st === 'done') { n++; gap = 0; best = Math.max(best, n) }
    else if (st === 'today' || st === 'rest') { /* no corta */ }
    else if (!hasPlan(S) && ++gap <= MAX_GAP) { /* margen */ }
    else { n = 0; gap = 0 }
    cur.setTime(cur.getTime() + DAY)
  }
  return best
}

// Los últimos 7 días (de más viejo a hoy) para dibujar los puntitos de la racha.
export function lastDays(S0, today = new Date(), count = 7) {
  const S = norm(S0)
  const done = new Set(S.workouts.map(w => w.d))
  const tIso = iso(noon(today))
  return Array.from({ length: count }, (_, k) => {
    const d = new Date(noon(today).getTime() - (count - 1 - k) * DAY)
    const id = iso(d)
    return { d: id, wd: d.getDay(), status: dayStatus(S, id, tIso, done) }
  })
}

// Hitos que festejamos con una animación.
export const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365]
export const isMilestone = n => MILESTONES.includes(n)
export const nextMilestone = n => MILESTONES.find(m => m > n) ?? null

// The flame celebrates a new day added to the streak, once, instead of flickering forever.
// `seen` is the streak length the person last saw on screen (null the first time).
export const streakGrew = (seen, n) => n > 0 && seen != null && n > seen
