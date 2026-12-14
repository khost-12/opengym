// Gym-Bro — datos para las cards de rutinas: series, duración estimada, músculos, días y última vez.
import { exOr } from './exercises.js'

export const BP_ES = {
  back: 'Espalda', cardio: 'Cardio', chest: 'Pecho', 'lower arms': 'Antebrazos', 'lower legs': 'Pantorrillas',
  neck: 'Cuello', shoulders: 'Hombros', 'upper arms': 'Brazos', 'upper legs': 'Piernas', waist: 'Abdomen',
}
export const WD_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

// Minutos estimados: por serie ~40 s de trabajo + el descanso; cardio usa sus minutos.
export function estMinutes(ex = [], restSec = 90) {
  let sec = 0
  for (const c of ex) {
    const n = Math.max(1, c.sets || 1)
    if (c.min) { sec += c.min * 60; continue }
    const work = c.sec || 40
    sec += n * work + (n - 1) * (c.rest ?? restSec) + 60   // +1 min de preparación por ejercicio
  }
  return Math.round(sec / 60)
}

export function routineCard(S, r, lookup = exOr) {
  const ex = r.ex || []
  const sets = ex.reduce((a, c) => a + Math.max(1, c.sets || 1), 0)
  const count = {}
  for (const c of ex) {
    const bp = lookup(c.id)?.bp
    if (bp) count[bp] = (count[bp] || 0) + Math.max(1, c.sets || 1)
  }
  const muscles = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([bp]) => BP_ES[bp] || bp)
  const days = [1, 2, 3, 4, 5, 6, 0].filter(d => S.week?.[d] === r.id).map(d => WD_SHORT[d])
  const mine = (S.workouts || []).filter(w => w.routineId === r.id).map(w => w.d).sort()
  return {
    exercises: ex.length, sets, minutes: estMinutes(ex, S.restSec ?? 90),
    muscles, days, lastDone: mine.at(-1) || null, timesDone: mine.length,
  }
}

// "hoy", "ayer", "hace 3 días", "hace 2 semanas" o null
export function agoLabel(iso, today = new Date()) {
  if (!iso) return null
  const a = new Date(iso + 'T12:00:00'), b = new Date(today); b.setHours(12, 0, 0, 0)
  const d = Math.round((b - a) / 864e5)
  if (d <= 0) return 'hoy'
  if (d === 1) return 'ayer'
  if (d < 14) return `hace ${d} días`
  return `hace ${Math.round(d / 7)} semanas`
}
