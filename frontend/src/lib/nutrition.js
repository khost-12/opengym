// Gym-Bro — Nutrición: gasto diario estimado (perfil + entrenos) y registro de comidas.
// Todo opcional en el estado (S.food, S.foods, S.nutrition): una app vieja sigue igual.
import { bmr, proteinG } from './profile.js'
import { uid } from './format.js'
import { stepsKcal } from './watch.js'

export const MEALS = [
  { id: 'breakfast', label: 'Desayuno' },
  { id: 'lunch', label: 'Almuerzo' },
  { id: 'snack', label: 'Merienda' },
  { id: 'dinner', label: 'Cena' },
  { id: 'extra', label: 'Snacks' },
]

// Actividad fuera del gimnasio (el entreno se suma aparte, con lo que registraste).
export const LIFESTYLES = [
  { value: 'sedentary', label: 'Sedentaria', hint: 'Trabajo sentado, poco caminar', factor: 1.2 },
  { value: 'light', label: 'Liviana', hint: 'Camino un rato todos los días', factor: 1.35 },
  { value: 'active', label: 'Activa', hint: 'Trabajo de pie o camino mucho', factor: 1.5 },
  { value: 'very', label: 'Muy activa', hint: 'Trabajo físico pesado', factor: 1.7 },
]

const GOAL_DELTA = { muscle: 300, fat: -450, strength: 200, health: 0 }
export const GOAL_TEXT = { muscle: 'Ganar músculo: +300 kcal', fat: 'Perder grasa: −450 kcal', strength: 'Ganar fuerza: +200 kcal', health: 'Mantenimiento' }

export function nutritionPrefs(S = {}) {
  const n = S.nutrition || {}
  return { lifestyle: LIFESTYLES.some(l => l.value === n.lifestyle) ? n.lifestyle : 'light', kcalGoal: n.kcalGoal > 0 ? n.kcalGoal : null }
}

// Peso actual: el último pesaje registrado, si no el del perfil.
export function currentWeight(S = {}) {
  const bw = (S.bodyweight || []).filter(b => b.w > 0)
  if (bw.length) return [...bw].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || 0) - (b.t || 0))).at(-1).w
  return S.profile?.weightKg || null
}

// MET de un tramo de cardio según la velocidad (km/h): caminar ~3,5, trotar 8 km/h ~8.
export function cardioMet(speed) {
  const v = +speed || 0
  if (v <= 0) return 4
  if (v < 6.5) return Math.max(2, 2 + 0.3 * v)
  return Math.min(16, v * 1.0 + 0.3)
}
export const STRENGTH_MET = 5   // pesas, esfuerzo moderado-vigoroso con descansos

// kcal extra (sobre el basal) que gastó un entreno: MET neto × kg × horas.
export function workoutKcal(w, kg) {
  if (!w || !(kg > 0)) return 0
  let min = w.end > w.start ? (w.end - w.start) / 60000 : 0
  if (!(min > 0)) min = Math.max(20, (w.entries || []).reduce((n, e) => n + (e.sets || []).filter(s => s.done).length, 0) * 2.5)
  min = Math.min(min, 180)
  let cardioMin = 0, kcal = 0
  for (const e of w.entries || []) for (const s of e.sets || []) {
    if (s.done && s.min > 0) { cardioMin += s.min; kcal += (cardioMet(s.speed) - 1) * kg * (s.min / 60) }
  }
  kcal += (STRENGTH_MET - 1) * kg * (Math.max(0, min - cardioMin) / 60)
  return Math.round(kcal)
}

// Gasto y meta del día `d` (YYYY-MM-DD).
export function dayBudget(S = {}, d) {
  const p = S.profile || {}
  const kg = currentWeight(S)
  const basal = kg ? bmr({ ...p, weightKg: kg }) : null
  if (basal == null) return null
  const prefs = nutritionPrefs(S)
  const factor = LIFESTYLES.find(l => l.value === prefs.lifestyle).factor
  // Con pasos reales del reloj (Health Connect) se usan esos; si no, el nivel de actividad elegido.
  const steps = S.watch?.days?.[d]?.steps || 0
  const daily = steps > 0 ? Math.round(basal * 0.1) + stepsKcal(steps, kg) : Math.round(basal * (factor - 1))
  const workouts = (S.workouts || []).filter(w => w.d === d)
  const training = workouts.reduce((n, w) => n + workoutKcal(w, kg), 0)
  const total = basal + daily + training
  const delta = GOAL_DELTA[p.goal] ?? 0
  const target = prefs.kcalGoal || Math.max(1200, total + delta)
  const protein = proteinG({ ...p, weightKg: kg }) || Math.round(kg * 1.8)
  const fat = Math.round((target * 0.25) / 9)
  const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4))
  return { kg, basal, daily, steps, dailySource: steps > 0 ? 'watch' : 'lifestyle', training, workouts: workouts.length, total, delta: prefs.kcalGoal ? 0 : delta, target, macros: { p: protein, c: carbs, f: fat } }
}

const r1 = x => Math.round(x * 10) / 10

// Arma una entrada del diario a partir de un alimento (por 100 g) y los gramos comidos.
export function foodEntry(food, grams, meal, now = Date.now()) {
  const k = (+grams || 0) / 100
  return {
    id: uid(), food: food.id, name: food.name, g: Math.round(+grams || 0), meal,
    kcal: Math.round(food.kcal * k), p: r1(food.p * k), c: r1(food.c * k), f: r1(food.f * k), t: now,
  }
}
// Entrada cargada a mano (sin alimento).
export function manualEntry({ name, kcal, p = 0, c = 0, f = 0 }, meal, now = Date.now()) {
  return { id: uid(), name: String(name || 'Comida').trim().slice(0, 60) || 'Comida', meal, kcal: Math.max(0, Math.round(+kcal || 0)), p: r1(+p || 0), c: r1(+c || 0), f: r1(+f || 0), t: now }
}

export function dayEntries(S = {}, d) { return (S.food && S.food[d]) || [] }

export function totals(entries = []) {
  const t = entries.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), f: a.f + (e.f || 0) }), { kcal: 0, p: 0, c: 0, f: 0 })
  return { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), f: r1(t.f) }
}

// Mutadores para update(s => ...): solo tocan S.food / S.foods / S.nutrition.
export function addEntry(s, d, entry) {
  s.food = s.food || {}
  s.food[d] = [...(s.food[d] || []), entry]
  if (entry.food) s.foodRecent = [entry.food, ...(s.foodRecent || []).filter(x => x !== entry.food)].slice(0, 12)
  return s
}
export function removeEntry(s, d, id) {
  if (!s.food?.[d]) return s
  s.food[d] = s.food[d].filter(e => e.id !== id)
  if (!s.food[d].length) delete s.food[d]
  return s
}
// Copia las comidas de un día a otro (p. ej. "repetir lo de ayer") con ids nuevos.
export function copyMeal(s, fromD, toD, meal, now = Date.now()) {
  const src = dayEntries(s, fromD).filter(e => e.meal === meal)
  src.forEach(e => addEntry(s, toD, { ...e, id: uid(), t: now }))
  return src.length
}
export function saveCustomFood(s, food) {
  const f = { id: 'u' + uid(), name: String(food.name).trim().slice(0, 60), kcal: +food.kcal || 0, p: +food.p || 0, c: +food.c || 0, f: +food.f || 0, portion: +food.portion || 100, portionName: food.portionName || '1 porción', custom: true }
  s.foods = [...(s.foods || []), f]
  return f
}

export const shiftDay = (d, n) => {
  const [y, m, dd] = d.split('-').map(Number)
  const x = new Date(y, m - 1, dd + n)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
}
