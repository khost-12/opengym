// Gym-Bro — datos del reloj (Mi Fitness → Health Connect) y su análisis. Todo puro y testeado;
// el plugin nativo (HealthPlugin.java) solo entrega datos crudos.
// Se guarda un RESUMEN por día en S.watch (opcional): no toca S.workouts ni nada existente.

export const DAY_MS = 86400000
export const KEEP_DAYS = 120
export const SLEEP_GOAL_MIN = 7 * 60 + 30

export const isoLocal = ms => {
  const d = new Date(ms)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

// Etapas de sueño de Health Connect (SleepSessionRecord.Stage).
export const STAGE = { 1: 'awake', 2: 'light', 3: 'awake', 4: 'light', 5: 'deep', 6: 'rem', 7: 'awake' }

const pct = (arr, p) => {
  if (!arr.length) return null
  const a = [...arr].sort((x, y) => x - y)
  return a[Math.min(a.length - 1, Math.max(0, Math.floor((a.length - 1) * p)))]
}
const avg = a => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : null)
const round = x => (x == null ? null : Math.round(x))

// Resume lo que devuelve el plugin en un mapa { 'YYYY-MM-DD': {...} }.
export function summarize(raw = {}) {
  const days = {}
  const day = iso => (days[iso] = days[iso] || {})
  for (const [s, , n] of raw.steps || []) { const d = day(isoLocal(s)); d.steps = (d.steps || 0) + n }
  for (const [s, , k] of raw.kcal || []) { const d = day(isoLocal(s)); d.kcal = (d.kcal || 0) + k }
  const hrBy = {}
  for (const [t, b] of raw.hr || []) (hrBy[isoLocal(t)] = hrBy[isoLocal(t)] || []).push(b)
  const restBy = {}
  for (const [t, b] of raw.rest || []) (restBy[isoLocal(t)] = restBy[isoLocal(t)] || []).push(b)
  for (const iso of new Set([...Object.keys(hrBy), ...Object.keys(restBy)])) {
    const d = day(iso), h = hrBy[iso] || []
    if (h.length) { d.hrAvg = round(avg(h)); d.hrMax = Math.max(...h) }
    // Pulso en reposo: el que informa el reloj; si no hay, el 5 % más bajo del día (con datos suficientes).
    d.rest = restBy[iso] ? round(avg(restBy[iso])) : h.length >= 60 ? pct(h, 0.05) : d.rest
  }
  for (const ss of raw.sleep || []) {
    const d = day(isoLocal(ss.e))   // el sueño cuenta para el día en que te despertás
    const sl = d.sleep = d.sleep || { min: 0, deep: 0, rem: 0, light: 0, awake: 0, start: ss.s, end: ss.e }
    sl.start = Math.min(sl.start, ss.s); sl.end = Math.max(sl.end, ss.e)
    if (ss.stages?.length) {
      for (const [a, b, type] of ss.stages) {
        const m = Math.round((b - a) / 60000), k = STAGE[type] || 'light'
        sl[k] += m; if (k !== 'awake') sl.min += m
      }
    } else { const m = Math.round((ss.e - ss.s) / 60000); sl.min += m; sl.light += m }
  }
  return days
}

// Une el resumen nuevo con lo guardado (el nuevo manda por día) y descarta lo muy viejo.
export function mergeDays(old = {}, fresh = {}, today) {
  const out = { ...old, ...fresh }
  const limit = today ? Date.parse(today) - KEEP_DAYS * DAY_MS : -Infinity
  for (const k of Object.keys(out)) if (Date.parse(k) < limit) delete out[k]
  return out
}

export const maxHr = age => (age > 0 ? Math.round(208 - 0.7 * age) : 190)   // Tanaka

// Pulso durante un entreno registrado en la app: promedio, máximo y minutos por zona.
export function workoutHr(w, hr = [], age) {
  if (w?.start == null || !(w.end > w.start)) return null
  const xs = hr.filter(([t]) => t >= w.start && t <= w.end).sort((a, b) => a[0] - b[0])
  if (xs.length < 5) return null
  const hm = maxHr(age), zones = [0, 0, 0, 0, 0]
  xs.forEach(([t, b], i) => {
    const next = xs[i + 1]?.[0] ?? w.end
    const min = Math.min(2, (next - t) / 60000)
    const z = Math.max(0, Math.min(4, Math.floor((b / hm - 0.5) * 10)))
    if (b / hm >= 0.5) zones[z] += min
  })
  return { avg: round(avg(xs.map(x => x[1]))), max: Math.max(...xs.map(x => x[1])), zones: zones.map(m => Math.round(m)) }
}

// kcal por caminar: ~0,0005 kcal por paso y kg (≈ 0,035 kcal/paso a 70 kg).
export const stepsKcal = (steps, kg) => Math.round((steps || 0) * (kg || 70) * 0.0005)

const lastN = (days, today, n, f) => {
  const out = []
  for (let i = 0; i < n; i++) {
    const iso = isoLocal(Date.parse(today + 'T12:00:00') - i * DAY_MS)
    const v = f(days[iso]); if (v != null) out.push(v)
  }
  return out
}

// ¿Cómo llegás hoy? Mezcla el sueño de anoche y el pulso en reposo contra tu normal.
export function readiness(days = {}, today) {
  const d = days[today] || {}
  const base = avg(lastN(days, isoLocal(Date.parse(today + 'T12:00:00') - DAY_MS), 28, x => x?.rest))
  const sleep = d.sleep?.min ?? null
  if (sleep == null && d.rest == null) return null
  let score = 0, parts = 0
  if (sleep != null) { score += Math.min(1, sleep / SLEEP_GOAL_MIN) * 100; parts++ }
  if (d.rest != null && base) { score += Math.max(0, 100 - Math.max(0, d.rest - base) * 12); parts++ }
  if (!parts) return null
  score = Math.round(score / parts)
  const level = score >= 80 ? 'good' : score >= 60 ? 'ok' : 'low'
  const text = { good: 'Listo para darle con todo', ok: 'Normal: entrená como siempre', low: 'Día liviano: bajá un poco el peso o hacé menos series' }[level]
  const why = []
  if (sleep != null) why.push(`Dormiste ${fmtMin(sleep)}`)
  if (d.rest != null && base) why.push(`pulso en reposo ${d.rest} (tu normal ${Math.round(base)})`)
  return { score, level, text, why: why.join(' · ') }
}

// no-break spaces: "7 h 32" never splits across lines
export const fmtMin = m => `${Math.floor(m / 60)}\u00a0h\u00a0${String(Math.round(m % 60)).padStart(2, '0')}`

// Promedios de la última semana contra la anterior.
export function weekStats(days = {}, today) {
  const prev = isoLocal(Date.parse(today + 'T12:00:00') - 7 * DAY_MS)
  const s = (from, f) => round(avg(lastN(days, from, 7, f)))
  return {
    sleep: s(today, x => x?.sleep?.min), sleepPrev: s(prev, x => x?.sleep?.min),
    rest: s(today, x => x?.rest), restPrev: s(prev, x => x?.rest),
    steps: s(today, x => x?.steps), stepsPrev: s(prev, x => x?.steps),
  }
}

// ¿Rendís mejor cuando dormís bien? Compara el volumen de cada entreno contra el promedio de
// esa misma rutina, separando noches de 7 h o más de las de menos.
export function sleepVsPerformance(workouts = [], days = {}, cut = 7 * 60) {
  const byR = {}
  workouts.forEach(w => { if (w.vol > 0) (byR[w.routineId || w.name] = byR[w.routineId || w.name] || []).push(w.vol) })
  const good = [], bad = []
  for (const w of workouts) {
    const sl = days[w.d]?.sleep?.min, mean = avg(byR[w.routineId || w.name] || [])
    if (sl == null || !(w.vol > 0) || !mean) continue
    ;(sl >= cut ? good : bad).push(w.vol / mean)
  }
  if (good.length < 2 || bad.length < 2) return { enough: false, good: good.length, bad: bad.length }
  const diff = Math.round((avg(good) / avg(bad) - 1) * 100)
  return { enough: true, diff, good: good.length, bad: bad.length }
}

// Estado guardado en S.watch, siempre con forma válida.
export function watchState(S = {}) {
  const w = S.watch || {}
  return { on: !!w.on, lastSync: w.lastSync || 0, days: w.days || {}, sessions: w.sessions || {} }
}

// Aplica una sincronización dentro de update(s => ...). Solo escribe S.watch.
export function applySync(s, raw, now, age) {
  const today = isoLocal(now)
  const prev = watchState(s)
  const sessions = { ...prev.sessions }
  for (const w of s.workouts || []) {
    if (sessions[w.id]) continue
    const h = workoutHr(w, raw.hr || [], age)
    if (h) sessions[w.id] = h
  }
  s.watch = { ...(s.watch || {}), on: true, lastSync: now, days: mergeDays(prev.days, summarize(raw), today), sessions }
  return s
}

// Ventana a pedir: la primera vez 30 días; después desde 2 días antes de la última sincronización
// (Mi Fitness a veces sube el sueño o los pasos con atraso).
export function syncWindow(lastSync, now) {
  const first = now - 30 * DAY_MS
  return { start: lastSync ? Math.max(first, lastSync - 2 * DAY_MS) : first, end: now }
}
// No sincronizar más de una vez cada 15 minutos salvo que el usuario lo pida.
export const shouldAutoSync = (w, now) => !!w?.on && now - (w.lastSync || 0) > 15 * 60000
