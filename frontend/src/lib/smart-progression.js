// Gym-Bro — progresión inteligente según el RIR (repeticiones en reserva) y aviso de descarga.
//
// Regla por serie, mirando la misma serie de la última vez:
//   · hizo las reps y le sobraron 3+ (RIR ≥ 3)  → +2 saltos (estaba muy liviano)
//   · hizo las reps con RIR 2                     → +1 salto
//   · hizo las reps al límite (RIR 0–1)           → mismo peso (consolidar)
//   · sin RIR anotado e hizo las reps             → +1 salto
//   · le faltaron 1–2 reps                        → mismo peso
//   · le faltaron 3 o más                         → −1 salto
import { rirOf } from './effort.js'
import { defaultIncrement } from './progression.js'
import { weekKey } from './format.js'

const snap = (v, step) => Math.max(0, Math.round(v / step) * step)

export function suggestSet(prev, goal, inc) {
  if (!prev || !(prev.w > 0)) return null
  const r = prev.r || 0, rir = rirOf(prev)
  let steps, why
  if (r >= goal) {
    if (rir == null) { steps = 1; why = 'Hiciste todas las reps: +{inc}' }
    else if (rir >= 3) { steps = 2; why = `Te sobraron ${rir} reps: +{inc}` }
    else if (rir === 2) { steps = 1; why = 'RIR 2: +{inc}' }
    else { steps = 0; why = `Al límite (RIR ${rir}): mismo peso` }
  } else if (goal - r <= 2) { steps = 0; why = `Faltaron ${goal - r} reps: mismo peso` }
  else { steps = -1; why = `Faltaron ${goal - r} reps: −{inc}` }
  const w = snap(prev.w + steps * inc, inc / 2)
  const amount = String(Math.abs(steps || 1) * inc).replace('.', ',') + ' kg'
  return { w, steps, why: why.replace('{inc}', amount) }
}

// Ajusta la receta de progresión clásica con el RIR promedio de la última sesión.
export function rirAdjust(p, lastSets, inc) {
  if (!p || p.kind !== 'up' || p.weight == null) return p
  const rirs = (lastSets || []).map(rirOf).filter(x => x != null)
  if (rirs.length < 2) return p
  const avg = rirs.reduce((a, b) => a + b, 0) / rirs.length
  if (avg <= 1) return { ...p, kind: 'hold', weight: p.weight - inc, why: ['Hiciste todo pero al límite (RIR {0}): mismo peso una vez más.', Math.round(avg * 10) / 10] }
  if (avg >= 3.5) return { ...p, weight: p.weight + inc, why: ['Te sobraron muchas reps (RIR {0}): subí el doble.', Math.round(avg * 10) / 10] }
  return p
}

export const incFor = (cfg, unit) => (cfg.inc > 0 ? cfg.inc : defaultIncrement(cfg.id, unit))

// ------------------------------------------------------------------ descarga (deload) --

export const DELOAD = { minWeeks: 5, maxWeeks: 8, hardRir: 1, days: 7, weightFactor: 0.9 }

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

// Semanas seguidas entrenando (hasta esta semana), contando desde la última descarga.
export function trainingWeeks(S, now = new Date()) {
  const since = S.deload?.last || '0000-00-00'
  const weeks = new Set((S.workouts || []).filter(w => w.d > since).map(w => weekKey(w.d)))
  let n = 0, d = new Date(now)
  for (let i = 0; i < 60; i++) {
    if (weeks.has(weekKey(iso(d)))) n++
    else if (i > 0) break
    d = addDays(d, -7)
  }
  return n
}

// ¿Conviene una semana de descarga? Devuelve { due, reason, weeks, avgRir }.
export function deloadCheck(S, now = new Date()) {
  const today = iso(now)
  if (isDeloadActive(S, now)) return { due: false, active: true }
  if (S.deload?.snoozeUntil && S.deload.snoozeUntil > today) return { due: false, snoozed: true }
  const weeks = trainingWeeks(S, now)
  const from = iso(addDays(now, -14))
  const rirs = (S.workouts || []).filter(w => w.d >= from).flatMap(w => w.entries.flatMap(e => e.sets.filter(s => s.done).map(rirOf))).filter(x => x != null)
  const avgRir = rirs.length >= 8 ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null
  if (weeks >= DELOAD.maxWeeks) return { due: true, weeks, avgRir, reason: `Llevás ${weeks} semanas seguidas entrenando. Una semana suave ayuda a recuperar y seguir progresando.` }
  if (weeks >= DELOAD.minWeeks && avgRir != null && avgRir <= DELOAD.hardRir) return { due: true, weeks, avgRir, reason: `${weeks} semanas seguidas y tus series vienen al límite (RIR ${avgRir.toFixed(1)}). Es buen momento para descargar.` }
  return { due: false, weeks, avgRir }
}

export const isDeloadActive = (S, now = new Date()) => !!S.deload?.until && S.deload.until >= iso(now)

export function startDeload(S, now = new Date()) {
  S.deload = { ...(S.deload || {}), until: iso(addDays(now, DELOAD.days - 1)), last: iso(now), snoozeUntil: null }
  return S
}
export function snoozeDeload(S, now = new Date(), days = 7) {
  S.deload = { ...(S.deload || {}), snoozeUntil: iso(addDays(now, days)) }
  return S
}

// Series durante la descarga: 90 % del peso y una serie menos (mínimo 2).
export function deloadSets(sets) {
  const keep = Math.max(2, sets.length - 1)
  return sets.slice(0, Math.min(sets.length, keep)).map(s => (s.w > 0 ? { ...s, w: Math.round(s.w * DELOAD.weightFactor / 1.25) * 1.25 } : s))
}
