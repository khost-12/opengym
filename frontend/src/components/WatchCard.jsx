// Gym-Bro — tarjeta del reloj en Inicio: cómo llegás hoy (sueño + pulso en reposo).
import { useNavigate } from 'react-router-dom'
import { readiness, watchState, fmtMin } from '../lib/watch.js'
import { todayISO } from '../lib/format.js'
import Icon from './Icon.jsx'
import ProgressRing from './ProgressRing.jsx'

const COL = { good: 'var(--acc)', ok: 'var(--yellow)', low: 'var(--orange)' }

export default function WatchCard({ S }) {
  const nav = useNavigate()
  const w = watchState(S)
  if (!w.on) return null
  const r = readiness(w.days, todayISO())
  const d = w.days[todayISO()] || {}
  return <div className="card press" style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }} onClick={() => nav('/watch')}>
    {r ? <ProgressRing value={r.score / 100} size={64} stroke={7} color={COL[r.level]}><div style={{ fontWeight: 700, fontSize: 'var(--fs-lg)' }}>{r.score}</div></ProgressRing>
      : <span className="lrow-i" style={{ '--tint': 'var(--teal)' }}><Icon name="heart" /></span>}
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="small dim">Tu reloj hoy</div>
      <div style={{ fontWeight: 600 }}>{r ? r.text : 'Todavía sin datos de hoy'}</div>
      <div className="small dim">{[d.sleep && `Sueño ${fmtMin(d.sleep.min)}`, d.steps && `${d.steps.toLocaleString('es-AR')} pasos`, d.rest && `reposo ${d.rest} lpm`].filter(Boolean).join(' · ') || 'Abrí para sincronizar'}</div>
    </div>
    <Icon name="chevronRight" className="dim" />
  </div>
}
