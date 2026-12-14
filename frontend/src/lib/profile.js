// Gym-Bro — perfil del usuario creado en el onboarding (altura, peso, edad, objetivo…).
// Todo puro: la vista Onboarding solo junta respuestas y llama a estas funciones.

export const SEXES = [
  { value: 'male', label: 'Hombre' },
  { value: 'female', label: 'Mujer' },
]
export const GOALS = [
  { value: 'muscle', label: 'Ganar músculo', icon: 'dumbbell' },
  { value: 'fat', label: 'Perder grasa', icon: 'flame' },
  { value: 'strength', label: 'Ganar fuerza', icon: 'trophy' },
  { value: 'health', label: 'Estar en forma', icon: 'heart' },
]
export const LEVELS = [
  { value: 'beginner', label: 'Principiante', hint: 'Menos de 6 meses entrenando' },
  { value: 'intermediate', label: 'Intermedio', hint: 'De 6 meses a 2 años' },
  { value: 'advanced', label: 'Avanzado', hint: 'Más de 2 años' },
]

// Rangos razonables para un adulto; fuera de esto casi seguro es un error de tipeo.
export const LIMITS = {
  age: [13, 100], heightCm: [120, 230], weightKg: [30, 300], daysPerWeek: [1, 7],
}

const inRange = (v, [lo, hi]) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi

// Valida un campo; devuelve el mensaje de error o null.
export function fieldError(key, value) {
  switch (key) {
    case 'name': return String(value || '').trim().length >= 1 ? null : 'Escribí tu nombre'
    case 'sex': return SEXES.some(s => s.value === value) ? null : 'Elegí una opción'
    case 'goal': return GOALS.some(s => s.value === value) ? null : 'Elegí un objetivo'
    case 'level': return LEVELS.some(s => s.value === value) ? null : 'Elegí tu nivel'
    case 'targetKg':
      return value == null || value === '' || inRange(value, LIMITS.weightKg) ? null
        : `Entre ${LIMITS.weightKg[0]} y ${LIMITS.weightKg[1]} kg`
    default: {
      const lim = LIMITS[key]
      if (!lim) return null
      const unit = { age: 'años', heightCm: 'cm', weightKg: 'kg', daysPerWeek: 'días' }[key]
      return inRange(value, lim) ? null : `Entre ${lim[0]} y ${lim[1]} ${unit}`
    }
  }
}

export const PROFILE_FIELDS = ['name', 'sex', 'age', 'heightCm', 'weightKg', 'goal', 'level', 'daysPerWeek']

export function profileErrors(a) {
  const out = {}
  for (const k of [...PROFILE_FIELDS, 'targetKg']) {
    const e = fieldError(k, a?.[k]); if (e) out[k] = e
  }
  return out
}

const r1 = x => Math.round(x * 10) / 10

// Índice de masa corporal (kg / m²).
export function bmi(weightKg, heightCm) {
  if (!(weightKg > 0) || !(heightCm > 0)) return null
  const m = heightCm / 100
  return r1(weightKg / (m * m))
}

export function bmiCategory(v) {
  if (v == null) return null
  if (v < 18.5) return 'Bajo peso'
  if (v < 25) return 'Normal'
  if (v < 30) return 'Sobrepeso'
  return 'Obesidad'
}

// Metabolismo basal, fórmula de Mifflin–St Jeor (kcal/día).
export function bmr({ sex, weightKg, heightCm, age }) {
  if (!(weightKg > 0 && heightCm > 0 && age > 0)) return null
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(base + (sex === 'female' ? -161 : 5))
}

// Factor de actividad según los días de entreno por semana.
export function activityFactor(days) {
  if (days <= 1) return 1.2
  if (days <= 3) return 1.375
  if (days <= 5) return 1.55
  return 1.725
}

// Calorías de mantenimiento y una meta según el objetivo.
export function calories(p) {
  const b = bmr(p)
  if (b == null) return null
  const maintenance = Math.round(b * activityFactor(p.daysPerWeek || 3))
  const delta = { muscle: 300, fat: -450, strength: 200, health: 0 }[p.goal] ?? 0
  return { maintenance, target: maintenance + delta }
}

// Proteína diaria sugerida (g): 1,6–2,2 g/kg según el objetivo.
export function proteinG(p) {
  if (!(p.weightKg > 0)) return null
  const perKg = { muscle: 2, fat: 2.2, strength: 1.8, health: 1.6 }[p.goal] ?? 1.6
  return Math.round(p.weightKg * perKg)
}

// Arma el perfil definitivo a partir de las respuestas. Lanza si algo es inválido.
export function buildProfile(a, now = new Date()) {
  const errs = profileErrors(a)
  const keys = Object.keys(errs)
  if (keys.length) throw new Error(errs[keys[0]])
  const p = {
    name: String(a.name).trim().slice(0, 40),
    sex: a.sex, age: Math.round(a.age), heightCm: Math.round(a.heightCm),
    weightKg: r1(a.weightKg), goal: a.goal, level: a.level, daysPerWeek: Math.round(a.daysPerWeek),
    targetKg: a.targetKg ? r1(a.targetKg) : null,
    createdAt: now.toISOString(),
  }
  return p
}

// Aplica el perfil al estado de la app: lo guarda, anota el peso de hoy, el peso objetivo
// y el sexo del mapa muscular. Muta S (pensado para useStore().update).
export function applyProfile(S, p, todayIso) {
  S.profile = p
  S.unit = 'kg'
  S.body = p.sex === 'female' ? 'female' : 'male'
  if (p.targetKg) S.targetW = p.targetKg
  S.bodyweight = (S.bodyweight || []).filter(b => b.d !== todayIso)
  S.bodyweight.push({ d: todayIso, w: p.weightKg, t: Date.now() })
  S.bodyweight.sort((x, y) => (x.d < y.d ? -1 : 1))
  return S
}

export const isOnboarded = S => !!S?.profile?.createdAt
