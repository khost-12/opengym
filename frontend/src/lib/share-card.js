// Gym-Bro — datos de la tarjeta para compartir el entreno (WhatsApp / Instagram).
// summaryData() es puro; drawShareCard() lo dibuja en un canvas 1080×1350 (formato feed de IG).
import { exOr } from './exercises.js'
import { workoutVolume } from './history.js'
import { currentStreak } from './streak.js'

const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')
const num = n => Math.round(n).toLocaleString('es-AR')
export function fmtMin(ms) {
  const m = Math.max(0, Math.round(ms / 60000))
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

export function summaryData(w, S, prs = []) {
  const done = (w.entries || []).map(e => ({ e, sets: e.sets.filter(s => s.done) })).filter(x => x.sets.length)
  const sets = done.reduce((n, x) => n + x.sets.length, 0)
  const top = done.map(({ e, sets }) => {
    const best = sets.reduce((b, s) => ((s.w || 0) > (b.w || 0) || ((s.w || 0) === (b.w || 0) && (s.r || 0) > (b.r || 0)) ? s : b), sets[0])
    const label = best.sec != null ? `${sets.length} × ${best.sec} s`
      : best.w ? `${sets.length} series · ${String(best.w).replace('.', ',')} ${S.unit || 'kg'} × ${best.r}`
      : `${sets.length} × ${best.r} reps`
    return { name: cap(exOr(e.id)?.n || e.id), label, pr: prs.includes(e.id) }
  })
  return {
    title: w.name || 'Entreno',
    date: new Date((w.d || '') + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }),
    duration: fmtMin((w.end || 0) - (w.start || 0)),
    volume: `${num(w.vol ?? workoutVolume(w))} ${S.unit || 'kg'}`,
    sets, prs: prs.length,
    streak: currentStreak(S, new Date((w.d || '') + 'T20:00:00')),
    exercises: top.slice(0, 7), more: Math.max(0, top.length - 7),
    name: S.profile?.name || '',
  }
}

// Dibuja la tarjeta. `ctx` es un CanvasRenderingContext2D de 1080×1350.
export function drawShareCard(ctx, d, accent = '#30d158') {
  const W = 1080, H = 1350, P = 80
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
  const g = ctx.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, 900)
  g.addColorStop(0, accent + '55'); g.addColorStop(1, '#00000000')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  const font = (w, s) => `${w} ${s}px system-ui, -apple-system, Roboto, sans-serif`
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = accent; ctx.font = font(800, 34); ctx.fillText('GYM-BRO', P, P + 30)
  ctx.fillStyle = '#ffffffaa'; ctx.font = font(500, 30); ctx.fillText(cap(d.date), P, P + 80)
  ctx.fillStyle = '#fff'; ctx.font = font(800, 76); ctx.fillText(fit(ctx, d.title, W - 2 * P), P, P + 175)
  // métricas
  const stats = [['Tiempo', d.duration], ['Volumen', d.volume], ['Series', String(d.sets)], [d.prs ? 'Récords' : 'Racha', d.prs ? `${d.prs} 🏆` : `${d.streak} 🔥`]]
  const bw = (W - 2 * P - 30) / 2, bh = 150
  stats.forEach(([k, v], i) => {
    const x = P + (i % 2) * (bw + 30), y = P + 230 + Math.floor(i / 2) * (bh + 26)
    round(ctx, x, y, bw, bh, 28, '#1c1c1e')
    ctx.fillStyle = '#ffffff88'; ctx.font = font(500, 28); ctx.fillText(k, x + 30, y + 50)
    ctx.fillStyle = i === 3 ? accent : '#fff'; ctx.font = font(800, 52); ctx.fillText(fit(ctx, v, bw - 60), x + 30, y + 118)
  })
  // ejercicios
  let y = P + 230 + 2 * (bh + 26) + 50
  ctx.fillStyle = '#ffffff88'; ctx.font = font(600, 28); ctx.fillText('EJERCICIOS', P, y); y += 24
  for (const ex of d.exercises) {
    y += 70
    ctx.fillStyle = ex.pr ? accent : '#fff'; ctx.font = font(700, 34)
    ctx.fillText(fit(ctx, (ex.pr ? '🏆 ' : '') + ex.name, 560), P, y)
    ctx.fillStyle = '#ffffffaa'; ctx.font = font(500, 30); ctx.textAlign = 'right'
    ctx.fillText(fit(ctx, ex.label, 340), W - P, y); ctx.textAlign = 'left'
  }
  if (d.more) { y += 56; ctx.fillStyle = '#ffffff66'; ctx.font = font(500, 28); ctx.fillText(`+${d.more} ejercicios más`, P, y) }
  ctx.fillStyle = '#ffffff55'; ctx.font = font(500, 26)
  ctx.fillText(d.name ? `${d.name} · hecho con Gym-Bro` : 'Hecho con Gym-Bro', P, H - P + 10)
}

function round(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fillStyle = fill; ctx.fill()
}
// Recorta con "…" si no entra en `max` px.
export function fit(ctx, text, max) {
  let t = String(text)
  if (ctx.measureText(t).width <= max) return t
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}
