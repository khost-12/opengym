// Gym-Bro — lo que muestra el widget de inicio de Android (lo dibuja GymBroWidget.java).
import { currentStreak } from './streak.js'
import { weekProgress } from './ring.js'
import { effectiveRoutine } from './history.js'

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function widgetData(S0, now = new Date()) {
  const S = { dayPlan: {}, week: {}, routines: [], workouts: [], ...S0 }
  const d = iso(now)
  const streak = currentStreak(S, now)
  const wk = weekProgress(S, now)
  const doneToday = S.workouts.some(w => w.d === d)
  const r = effectiveRoutine(S, d)
  const today = S.active ? `En curso: ${S.active.name}`
    : doneToday ? '✓ Entreno de hoy hecho'
    : r ? `Hoy: ${r.name}` : 'Hoy: descanso'
  return { streak, today, week: `Semana ${wk.done}/${wk.goal}`, updated: now.getTime() }
}
