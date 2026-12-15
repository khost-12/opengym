// Gym-Bro — Reloj: datos de Mi Fitness vía Health Connect y su análisis.
import { dayLabel } from '../lib/day-label.js'
import { pct } from '../lib/nbsp.js'
import { TONE, readinessTone, trendTone } from '../lib/tone.js'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO, fmtDate } from '../lib/format.js'
import { watchState, readiness, weekStats, sleepVsPerformance, fmtMin, isoLocal, DAY_MS, maxHr } from '../lib/watch.js'
import { watchStatus, watchConnect, watchOpenSettings, MOBILE } from '../lib/mobile.js'
import { syncWatch } from '../lib/watch-sync.js'
import ProgressRing from '../components/ProgressRing.jsx'
import Icon from '../components/Icon.jsx'
import { Button } from '../components/ui.jsx'
import { confirmSheet } from '../sheets.jsx'
import { vibrate } from '../lib/haptics.js'

const ZCOL = ['#6b7280', 'var(--blue)', 'var(--green)', 'var(--orange)', 'var(--red)']
const n = x => (x == null ? '—' : Math.round(x).toLocaleString('es-AR'))
const delta = (a, b, unit = '', good = 1) => {
  if (a == null || b == null || a === b) return null
  const d = a - b, col = TONE[trendTone(d, good)]
  return <span style={{ color: col, fontSize: 'var(--fs-sm)' }}> {d > 0 ? '▲' : '▼'} {Math.abs(Math.round(d)).toLocaleString('es-AR')}{unit}</span>
}

export default function Watch() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const toast = useUI(s => s.toast)
  const w = watchState(S)
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { watchStatus().then(setSt) }, [])
  useEffect(() => { if (w.on) syncWatch().catch(() => {}) }, [])

  const sync = async () => {
    setBusy(true)
    try {
      const r = await syncWatch({ force: true })
      if (r.ok) { vibrate('success'); toast(r.raw.steps + r.raw.hr + r.raw.sleep ? 'Datos del reloj actualizados' : 'Sin datos nuevos: abrí Mi Fitness para que sincronice') }
      else if (r.status && !r.status.granted) toast('Falta el permiso de Health Connect')
    } catch (e) { toast('No se pudo leer Health Connect') }
    setBusy(false)
  }
  const connect = async () => {
    setBusy(true)
    const s2 = await watchConnect(); setSt(s2)
    if (s2.granted) { update(s => { s.watch = { ...(s.watch || {}), on: true } }); setBusy(false); await sync(); return }
    setBusy(false)
    if (!s2.available) toast(s2.web ? 'Esto funciona en el APK del teléfono' : 'Necesitás Android 14 o más')
    else toast('Sin permiso: activalo en Health Connect')
  }

  const today = todayISO()
  const r = readiness(w.days, today)
  const ws = weekStats(w.days, today)
  const svp = sleepVsPerformance(S.workouts, w.days)
  const last = w.days[today]?.sleep || w.days[isoLocal(Date.now() - DAY_MS)]?.sleep
  const week = Array.from({ length: 7 }, (_, i) => isoLocal(Date.parse(today + 'T12:00:00') - (6 - i) * DAY_MS))
  const maxSteps = Math.max(10000, ...week.map(d => w.days[d]?.steps || 0))
  const recent = S.workouts.filter(x => w.sessions[x.id]).slice(-5).reverse()

  return <div className="narrow">
    <div className="hdr">
      <button className="iconbtn" onClick={() => nav(-1)} aria-label="Volver"><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, margin: '0 12px' }}><h1 style={{ margin: 0 }}>Reloj</h1><div className="sub">Mi Fitness · Health Connect</div></div>
      {w.on && <button className="iconbtn" disabled={busy} onClick={sync} aria-label="Sincronizar"><Icon name="reset" /></button>}
    </div>

    {!w.on ? <div className="card">
      <h2>Conectá tu reloj</h2>
      <ol style={{ paddingLeft: 20, lineHeight: 1.6, margin: '6px 0 14px' }}>
        <li>En <b>Mi Fitness</b>: Perfil → Ajustes → Cuentas → <b>Health Connect</b>.</li>
        <li>Activá pasos, sueño, frecuencia cardíaca y entrenamientos.</li>
        <li>Volvé acá y tocá <b>Conectar</b>. Gym-Bro solo lee; nada sale del teléfono.</li>
      </ol>
      <Button variant="primary" icon="heart" disabled={busy} onClick={connect}>Conectar</Button>
      {st && !st.available && <div className="small dim" style={{ marginTop: 10 }}>{st.web || !MOBILE ? 'Disponible en la app del teléfono.' : st.sdk ? `Tu Android (versión de sistema ${st.sdk}) no trae Health Connect integrado: necesita Android 14 o más.` : 'Esta versión de la app todavía no tiene el conector del reloj: instalá la 1.3.0.'}</div>}
      {st?.available && !st.granted && <><div style={{ height: 8 }} /><Button onClick={watchOpenSettings}>Abrir permisos de Health Connect</Button></>}
    </div> : <>
      <div className="card" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <ProgressRing value={(r?.score || 0) / 100} size={96} stroke={9} color={TONE[readinessTone(r?.level)] || 'var(--surface-3)'}>
          <div className="ring-big" style={{ fontSize: 'var(--fs-xl)' }}>{r ? r.score : '—'}</div><div className="ring-sm">hoy</div>
        </ProgressRing>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 'var(--fs-lg)' }}>{r ? r.text : 'Sin datos de hoy todavía'}</div>
          <div className="small dim" style={{ marginTop: 4 }}>{r ? r.why : 'Abrí Mi Fitness para que sincronice el reloj y después tocá ↻.'}</div>
        </div>
      </div>

      {last && <div className="card">
        <div className="row between"><h2 style={{ margin: 0 }}>Última noche</h2><span style={{ fontWeight: 700 }}>{fmtMin(last.min)}</span></div>
        <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', margin: '10px 0 6px', background: 'var(--surface-2)' }}>
          {[['deep', 'var(--blue)'], ['light', 'var(--teal)'], ['rem', 'var(--purple)'], ['awake', 'var(--orange)']].map(([k, c]) => last[k] > 0 && <div key={k} style={{ flex: last[k], background: c }} />)}
        </div>
        <div className="small dim">Profundo {fmtMin(last.deep)} · Ligero {fmtMin(last.light)} · REM {fmtMin(last.rem)} · Despierto {last.awake} min</div>
      </div>}

      <div className="card">
        <h2>Última semana</h2>
        <div className="row between"><span className="dim">Sueño promedio</span><span>{ws.sleep != null ? fmtMin(ws.sleep) : '—'}{delta(ws.sleep, ws.sleepPrev, ' min')}</span></div>
        <div className="row between"><span className="dim">Pulso en reposo</span><span>{n(ws.rest)} lpm{delta(ws.rest, ws.restPrev, '', -1)}</span></div>
        <div className="row between"><span className="dim">Pasos por día</span><span>{n(ws.steps)}{delta(ws.steps, ws.stepsPrev)}</span></div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 70, marginTop: 12 }}>
          {week.map(d => <div key={d} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ height: Math.max(3, (w.days[d]?.steps || 0) / maxSteps * 56), background: (w.days[d]?.steps || 0) >= 8000 ? TONE.good : 'var(--surface-3)', borderRadius: 4 }} />
            <div className="small dim" style={{ fontSize: 'var(--fs-xs)' }}>{dayLabel(d)}</div>
          </div>)}
        </div>
        <div className="small dim row" style={{ gap: 6, marginTop: 8 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: TONE.good, flex: 'none' }} />Pasos por día · en verde, 8.000 o más</div>
      </div>

      <div className="card">
        <h2>¿Rendís mejor si dormís bien?</h2>
        {svp.enough
          ? <div>{svp.diff >= 0 ? <>Después de dormir 7 h o más movés <b style={{ color: 'var(--acc-text)' }}>{pct(svp.diff)} más volumen</b> en la misma rutina.</> : <>Curioso: dormir 7 h o más no te dio más volumen ({pct(svp.diff)}). Sumá más semanas para confirmarlo.</>}
            <div className="small dim" style={{ marginTop: 4 }}>{svp.good} entrenos con buen sueño vs {svp.bad} con poco.</div></div>
          : <div className="dim">Necesito al menos 2 entrenos con 7 h o más de sueño y 2 con menos para comparar (llevo {svp.good} y {svp.bad}).</div>}
      </div>

      {recent.length > 0 && <div className="card">
        <h2>Pulso en tus entrenos</h2>
        {recent.map(x => { const h = w.sessions[x.id]; const tot = h.zones.reduce((a, b) => a + b, 0) || 1
          return <div key={x.id} style={{ padding: '8px 0', borderTop: '1px solid var(--sep)' }}>
            <div className="row between"><span>{x.name || S.routines.find(r => r.id === x.routineId)?.name || "Entreno"} <span className="small dim">· {fmtDate(x.d)}</span></span><span className="small">{h.avg} / {h.max} lpm</span></div>
            <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 6, background: 'var(--surface-2)' }}>
              {h.zones.map((m, i) => m > 0 && <div key={i} style={{ flex: m / tot, background: ZCOL[i] }} />)}
            </div>
          </div> })}
        <div className="small dim" style={{ marginTop: 8 }}>Promedio / máximo. Zonas 1→5 (gris→rojo) sobre tu máximo estimado de {maxHr(S.profile?.age)} lpm.</div>
      </div>}

      <div className="small dim" style={{ textAlign: 'center', margin: '4px 0 12px' }}>{w.lastSync ? 'Última sincronización: ' + new Date(w.lastSync).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div>
      <Button onClick={watchOpenSettings}>Permisos de Health Connect</Button>
      <div style={{ height: 8 }} />
      {/* a rare, reversible action: small red text with a confirmation, not a full-width
          button as loud as the primary one */}
      <button className="gb-link danger" style={{ display: 'block', margin: '8px auto 0', minHeight: 44, padding: '0 12px' }}
        onClick={() => confirmSheet({ title: 'Desconectar el reloj', message: 'Gym-Bro deja de leer datos nuevos. Lo que ya sincronizaste se queda y podés volver a conectar cuando quieras.', confirmText: 'Desconectar', danger: true, onConfirm: () => update(s => { if (s.watch) s.watch.on = false }) })}>
        Desconectar reloj</button>
    </>}
    <div style={{ height: 24 }} />
  </div>
}
