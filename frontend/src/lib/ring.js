// Gym-Bro — matemática del progress ring y de qué porcentaje mostrar.
import { effectiveRoutineId } from './history.js'

export const clamp01 = v => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0)

// Geometría SVG de un anillo: radio, circunferencia y el offset del trazo para `value` (0…1).
export function ringGeometry(size, stroke, value) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return { r, c, offset: c * (1 - clamp01(value)), center: size / 2 }
}

const isoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Progreso de la semana actual (lunes a domingo): entrenos hechos sobre la meta.
// La meta es la cantidad de días con rutina en el plan; si no hay plan, los días/semana del perfil.
export function weekProgress(S, today = new Date()) {
  const monday = new Date(today); monday.setHours(12, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return isoLocal(d) })
  const doneSet = new Set((S.workouts || []).map(w => w.d))
  const done = days.filter(d => doneSet.has(d)).length
  const planned = days.filter(d => effectiveRoutineId({ dayPlan: {}, week: {}, routines: [], ...S }, d)).length
  const goal = planned || S.profile?.daysPerWeek || 3
  return { done, goal, value: clamp01(done / goal), days, doneSet }
}

// Progreso del entreno en curso: series marcadas sobre series totales.
export function workoutProgress(active) {
  const sets = (active?.entries || []).flatMap(e => e.sets || [])
  const done = sets.filter(s => s.done).length
  return { done, total: sets.length, value: sets.length ? done / sets.length : 0 }
}
