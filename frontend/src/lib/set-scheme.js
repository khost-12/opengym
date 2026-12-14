// Gym-Bro — esquemas con reps (y peso) distintos por serie, p. ej. "2/2 × 12/8" = 12, 12, 8, 8.
// La config del ejercicio guarda `repsPlan: [12,12,8,8]` y opcionalmente `weightPlan`.
// Cada serie arrastra su propio peso de la última vez (pirámide), no un único peso para todas.

const clampInt = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(n)))

// Acepta "12,12,8,8", "12 12 8 8", "2x12 + 2x8", "2×12, 2×8" o "2/2 12/8".
export function parseScheme(text) {
  const s = String(text || '').toLowerCase().replace(/×/g, 'x').trim()
  if (!s) return null
  const slash = s.match(/^(\d+(?:\/\d+)+)\s*x?\s*(\d+(?:\/\d+)+)$/)
  if (slash) {
    const counts = slash[1].split('/').map(Number), reps = slash[2].split('/').map(Number)
    if (counts.length !== reps.length) return null
    return expand(counts.map((c, i) => [c, reps[i]]))
  }
  const parts = s.split(/[+,;\s]+/).filter(Boolean)
  const pairs = []
  for (const p of parts) {
    const m = p.match(/^(\d+)x(\d+)$/)
    if (m) pairs.push([+m[1], +m[2]])
    else if (/^\d+$/.test(p)) pairs.push([1, +p])
    else return null
  }
  return expand(pairs)
}
function expand(pairs) {
  const out = []
  for (const [c, r] of pairs) {
    if (!(c >= 1 && r >= 1)) return null
    for (let i = 0; i < Math.min(c, 20); i++) out.push(clampInt(r, 1, 200))
  }
  return out.length && out.length <= 20 ? out : null
}

// [12,12,8,8] → "2×12 + 2×8"
export function schemeLabel(plan) {
  if (!plan?.length) return ''
  const g = []
  for (const r of plan) {
    if (g.length && g[g.length - 1][1] === r) g[g.length - 1][0]++
    else g.push([1, r])
  }
  return g.map(([c, r]) => `${c}×${r}`).join(' + ')
}

export const hasScheme = cfg => Array.isArray(cfg?.repsPlan) && cfg.repsPlan.length > 0

// Arma las series de un ejercicio con esquema. `last` = sets hechos la última vez (o null).
// Peso de cada serie: el de la misma posición la última vez → weightPlan[i] → cfg.weight.
// `suggest(prev, goal)` (opcional) decide el peso nuevo de cada serie según cómo salió la
// última vez (lib/smart-progression.js → suggestSet). Devuelve { w, why } o null.
export function buildSchemeSets(cfg, last, suggest) {
  const plan = cfg.repsPlan
  return plan.map((r, i) => {
    const prev = last?.[i]
    const s = prev && suggest ? suggest(prev, prev.goal ?? r) : null
    const w = s ? s.w : prev && prev.w > 0 ? prev.w : (cfg.weightPlan?.[i] ?? cfg.weight ?? 0)
    return { w, r, done: false, goal: r, ...(s ? { hint: s.why } : {}) }
  })
}

// Resumen de las sugerencias para mostrar arriba del ejercicio.
export function schemeHint(sets) {
  const hints = sets.map(s => s.hint).filter(Boolean)
  if (!hints.length) return null
  const uniq = [...new Set(hints)]
  return uniq.length === 1 ? uniq[0] : sets.map((s, i) => s.hint ? `S${i + 1}: ${s.hint}` : null).filter(Boolean).join(' · ')
}

// Normaliza la config al guardar: sets = largo del plan, reps = primera serie.
export function withScheme(cfg, plan, weights) {
  if (!plan?.length) { const { repsPlan, weightPlan, ...rest } = cfg; return rest }
  const out = { ...cfg, repsPlan: plan, sets: plan.length, reps: plan[0] }
  const wp = (weights || []).slice(0, plan.length)
  if (wp.some(w => w > 0)) out.weightPlan = plan.map((_, i) => wp[i] ?? wp[wp.length - 1] ?? 0)
  else delete out.weightPlan
  return out
}

export const parseWeights = text => {
  // separador: espacio, "/" o ";" — la coma queda como decimal (42,5)
  const xs = String(text || '').split(/[\s;/]+/).filter(Boolean).map(x => parseFloat(x.replace(/,$/, '').replace(',', '.')))
  return xs.every(Number.isFinite) ? xs : null
}
