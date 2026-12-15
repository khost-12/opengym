// Gym-Bro — tiempos que cada usuario preestablece en Ajustes → "Tiempos".
// Todo es opcional en el estado guardado: si falta un campo se usa el valor por defecto,
// así una app ya instalada sigue igual que antes hasta que el usuario cambie algo
// (no hay migración de datos).
export const TIME_DEFAULTS = {
  restSec: 90,      // descanso entre series (ya existía en S.restSec)
  restExSec: 0,     // descanso al pasar al siguiente ejercicio (0 = sin descanso, como antes)
  timedSec: 45,     // duración por defecto de un ejercicio por tiempo (plancha, etc.)
  prepSec: 0,       // cuenta regresiva antes de una serie por tiempo (0 = apagada)
  sets: 3,          // series por defecto al agregar un ejercicio
  reps: 10,         // reps por defecto al agregar un ejercicio
}

export const TIME_OPTIONS = {
  restSec: [30, 45, 60, 75, 90, 120, 150, 180, 240, 300],
  restExSec: [0, 30, 60, 90, 120, 180, 240, 300],
  timedSec: [15, 20, 30, 45, 60, 90, 120],
  prepSec: [0, 3, 5, 10, 15],
  sets: [1, 2, 3, 4, 5, 6],
  reps: [5, 6, 8, 10, 12, 15, 20],
}

const num = (v, d, min = 0) => (Number.isFinite(+v) && +v >= min ? Math.round(+v) : d)

// Lee los tiempos del estado. S.restSec se mantiene donde estaba (compatibilidad);
// el resto vive en S.times.
export function timePrefs(S = {}) {
  const t = S.times || {}
  return {
    restSec: num(S.restSec, TIME_DEFAULTS.restSec, 0),
    restExSec: num(t.restExSec, TIME_DEFAULTS.restExSec, 0),
    timedSec: num(t.timedSec, TIME_DEFAULTS.timedSec, 1),
    prepSec: num(t.prepSec, TIME_DEFAULTS.prepSec, 0),
    sets: num(t.sets, TIME_DEFAULTS.sets, 1),
    reps: num(t.reps, TIME_DEFAULTS.reps, 1),
  }
}

// Escribe un tiempo dentro de update(s => ...). Solo toca la clave pedida.
export function setTimePref(s, key, value) {
  if (key === 'restSec') { s.restSec = value; return s }
  if (!(key in TIME_DEFAULTS)) return s
  s.times = { ...(s.times || {}), [key]: value }
  return s
}

// ¿Cuánto descanso arranca al tildar una serie?
//  - quedan series en el mismo ejercicio/superserie → descanso entre series
//  - terminó el ejercicio y quedan más → descanso entre ejercicios (si está configurado)
//  - terminó el entreno → nada
export function restAfterSet({ isLastExInUnit, unitDone, isLastUnit }, prefs) {
  if (unitDone) return isLastUnit ? 0 : prefs.restExSec
  return isLastExInUnit ? prefs.restSec : 0
}

// Config inicial de un ejercicio nuevo según el modo y los tiempos del usuario.
export function defaultsFor(mode, prefs) {
  if (mode === 'cardio') return { sets: 1, min: 20, speed: 8 }
  if (mode === 'time') return { sets: prefs.sets, sec: prefs.timedSec, weight: 0, mode: 'time' }
  return { sets: prefs.sets, reps: prefs.reps, weight: 0, mode: 'reps' }
}

export const fmtTime = s => (s <= 0 ? 'Off' : s < 60 ? s + ' s' : (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : s / 60 + ' min'))
