// Gym-Bro — card de racha: días seguidos entrenando + anillo de la semana.
// Los días hechos de la semana se ven en el calendario de Inicio, debajo: no se repiten acá.
import { useEffect, useRef, useState } from 'react'
import { currentStreak, bestStreak, isMilestone, nextMilestone, streakGrew } from '../lib/streak.js'
import { weekProgress } from '../lib/ring.js'
import { calendarSheet } from '../sheets.jsx'
import { success } from '../lib/haptics.js'
import Icon from './Icon.jsx'
import ProgressRing from './ProgressRing.jsx'

export default function StreakCard({ S }) {
  const n = currentStreak(S)
  const best = Math.max(n, bestStreak(S))
  const wk = weekProgress(S)
  const next = nextMilestone(n)
  const hit = isMilestone(n)
  // la llama se anima una vez cuando la racha sumó un día desde la última vez que la viste
  const [grew] = useState(() => {
    const raw = localStorage.getItem('gb_streak_seen')
    return streakGrew(raw == null ? null : +raw, n)
  })
  useEffect(() => { localStorage.setItem('gb_streak_seen', String(n)) }, [n])
  // festejo una sola vez por hito alcanzado
  const seen = useRef(false)
  useEffect(() => {
    const k = 'gb_milestone_' + n
    if (hit && !seen.current && !localStorage.getItem(k)) { localStorage.setItem(k, '1'); success() }
    seen.current = true
  }, [n, hit])

  return <div className={'card gb-streak press' + (hit ? ' hit' : '')} onClick={() => calendarSheet()}>
    <div className="gb-streak-top">
      <div>
        <div className="gb-streak-lbl">Racha</div>
        <div className="gb-streak-n">
          <Icon name="flame" className={'gb-flame' + (n ? ' lit' : '') + (grew ? ' grew' : '')} />
          <span key={n} className="pop">{n}</span>
          <small>{n === 1 ? 'día' : 'días'}</small>
        </div>
        <div className="gb-streak-sub">
          {n ? (next ? `${next - n} para llegar a ${next}` : '¡Leyenda!') : 'Entrená hoy para arrancar tu racha'}
          {best > 0 && <> · mejor: {best}</>}
        </div>
      </div>
      <ProgressRing value={wk.value} size={84} stroke={8}>
        <div className="ring-mid">{wk.done}<span>/{wk.goal}</span></div>
        <div className="ring-sm">semana</div>
      </ProgressRing>
    </div>
  </div>
}
