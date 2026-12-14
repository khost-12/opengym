// Gym-Bro — notificaciones locales (sin servidor) pensadas para seguirlas desde el smartwatch:
//  · "Descanso terminado" programada para el segundo exacto en que termina el descanso,
//    así suena/vibra aunque la pantalla esté apagada.
//  · "Entrenando" fija mientras dura el entreno, con la serie que sigue.
// Acá solo se arman los objetos (puro y testeable); mobile.js los entrega al plugin nativo.
import { exOr } from './exercises.js'

export const CHANNEL = { id: 'gymbro-entreno', name: 'Entreno (descanso y series)', importance: 5, vibration: true, visibility: 1 }
export const IDS = { rest: 900, ongoing: 901 }

const fmtW = w => (Math.round((w || 0) * 10) / 10).toString().replace('.', ',')
const exName = id => { const n = exOr(id)?.n || 'Ejercicio'; return n.charAt(0).toUpperCase() + n.slice(1) }

// Próxima serie sin hacer del entreno activo (respeta el ejercicio actual primero).
export function nextSet(active) {
  const entries = active?.entries || []
  const order = [...entries.keys()]
  const cur = active?.cur || 0
  order.sort((a, b) => (a < cur) - (b < cur) || a - b)   // desde el actual hacia adelante, luego los anteriores
  for (const i of order) {
    const e = entries[i]
    const k = (e.sets || []).findIndex(s => !s.done)
    if (k >= 0) return { entry: e, idx: k, set: e.sets[k], total: e.sets.length, name: exName(e.id) }
  }
  return null
}

export function setText(n, unit = 'kg') {
  if (!n) return '¡Último ejercicio hecho! Terminá el entreno.'
  const s = n.set
  const what = s.sec != null ? `${s.sec} s` : s.min != null ? `${s.min} min` : `${s.r ?? '?'} reps${s.w ? ` × ${fmtW(s.w)} ${unit}` : ''}`
  return `${n.name} · serie ${n.idx + 1}/${n.total}: ${what}`
}

export function progressOf(active) {
  const sets = (active?.entries || []).flatMap(e => e.sets || [])
  return { done: sets.filter(s => s.done).length, total: sets.length }
}

export function restNotification(endsAt, active, unit) {
  return {
    id: IDS.rest, channelId: CHANNEL.id,
    title: '⏱ Descanso terminado',
    body: setText(nextSet(active), unit),
    schedule: { at: new Date(endsAt), allowWhileIdle: true },
    smallIcon: 'ic_stat_gymbro', autoCancel: true,
  }
}

export function ongoingNotification(active, unit, restEndsAt) {
  const p = progressOf(active)
  const rest = restEndsAt ? ` · descanso hasta ${new Date(restEndsAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''
  return {
    id: IDS.ongoing, channelId: CHANNEL.id,
    title: `🏋 ${active?.name || 'Entreno'} · ${p.done}/${p.total} series`,
    body: 'Sigue: ' + setText(nextSet(active), unit) + rest,
    ongoing: true, autoCancel: false, silent: true,
    smallIcon: 'ic_stat_gymbro',
  }
}
