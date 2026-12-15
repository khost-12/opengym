// Gym-Bro — card de rutina: nombre, músculos, series, minutos, días y botón de empezar.
import { routineCard, agoLabel } from '../lib/routine-card.js'
import { glyphOf } from '../lib/glyphs.js'
import { startFlow } from '../sheets.jsx'
import { tap } from '../lib/haptics.js'
import Icon from './Icon.jsx'

export default function RoutineCard({ S, r, onOpen, today, compact, hidePlay }) {
  const c = routineCard(S, r)
  const ago = agoLabel(c.lastDone)
  return <div className={'gb-rcard press' + (today ? ' today' : '') + (compact ? ' compact' : '')} onClick={() => { tap(); onOpen?.() }}>
    <div className="gb-rcard-head">
      <span className="gb-rcard-i"><Icon name={glyphOf(r.emoji)} /></span>
      <div className="gb-rcard-t">
        {today && <div className="gb-rcard-k">Hoy</div>}
        <div className="gb-rcard-n">{r.name}</div>
        <div className="gb-rcard-m">{c.muscles.length ? c.muscles.join(' · ') : 'Sin ejercicios todavía'}</div>
      </div>
      {c.exercises > 0 && !hidePlay && <button className="gb-rcard-play press" aria-label="Empezar"
        onClick={e => { e.stopPropagation(); tap(); startFlow(r.id) }}><Icon name="play" /></button>}
    </div>
    <div className="gb-rcard-stats">
      <span><b>{c.exercises}</b> ejercicios</span>
      <span><b>{c.sets}</b> series</span>
      <span><b>~{c.minutes}</b> min</span>
    </div>
    {!compact && <div className="gb-rcard-foot">
      <div className="gb-chips">{c.days.length ? c.days.map(d => <span key={d} className="gb-chip">{d}</span>) : <span className="gb-chip off">Sin día asignado</span>}</div>
      {ago && <span className="gb-rcard-ago">{ago}</span>}
    </div>}
  </div>
}
