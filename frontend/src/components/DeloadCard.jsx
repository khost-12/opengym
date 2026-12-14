// Gym-Bro — aviso de semana de descarga en Inicio (o el estado si ya está activa).
import { useStore } from '../store/useStore.js'
import { deloadCheck, isDeloadActive, startDeload, snoozeDeload } from '../lib/smart-progression.js'
import { tap } from '../lib/haptics.js'
import Icon from './Icon.jsx'

export default function DeloadCard() {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  if (isDeloadActive(S)) {
    const until = new Date(S.deload.until + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric' })
    return <div className="card gb-deload on">
      <div className="gb-deload-h"><Icon name="moon" /><b>Semana de descarga</b></div>
      <p>Hasta el {until}: 90 % del peso y una serie menos. Recuperá y volvé más fuerte.</p>
      <button className="gb-link" onClick={() => { tap(); update(s => { s.deload = { ...s.deload, until: null } }) }}>Terminar descarga antes</button>
    </div>
  }
  const c = deloadCheck(S)
  if (!c.due) return null
  return <div className="card gb-deload">
    <div className="gb-deload-h"><Icon name="bolt" /><b>¿Semana de descarga?</b></div>
    <p>{c.reason}</p>
    <div className="gb-deload-b">
      <button className="btn primary press" onClick={() => { tap(); update(s => { startDeload(s) }) }}>Empezar 7 días</button>
      <button className="btn press" onClick={() => { tap(); update(s => { snoozeDeload(s) }) }}>Ahora no</button>
    </div>
  </div>
}
