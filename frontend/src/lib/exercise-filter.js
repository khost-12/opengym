// Gym-Bro — buscador y filtros de ejercicios: grupo (body_part), equipo, músculo objetivo
// (target) y músculos secundarios. Búsqueda sin tildes, también sobre las etiquetas en español.

export const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

const hay = (e, tr) => {
  const parts = [e.n, e.tg, e.eq, e.bp, e.mg, e.desc, ...(e.sm || [])]
  return fold(parts.concat(parts.filter(Boolean).map(tr)).join(' | '))
}

// Músculo trabajado (como objetivo o como secundario)
export const worksMuscle = (e, m) => e.tg === m || (e.sm || []).includes(m)

export function filterExercises(list, { q = '', bp = '', eq = '', muscle = '' } = {}, tr = x => x) {
  const words = fold(q).split(/\s+/).filter(Boolean)
  return list.filter(e =>
    (!bp || e.bp === bp) &&
    (!eq || e.eq === eq) &&
    (!muscle || worksMuscle(e, muscle)) &&
    (!words.length || (h => words.every(w => h.includes(w)))(hay(e, tr))))
}

// Músculos disponibles en una lista (objetivo primero por frecuencia, después secundarios).
export function musclesOf(list) {
  const n = {}
  for (const e of list) {
    if (e.tg) n[e.tg] = (n[e.tg] || 0) + 2
    for (const m of e.sm || []) n[m] = (n[m] || 0) + 1
  }
  return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([m]) => m)
}
