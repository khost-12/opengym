// Gym-Bro — onboarding por pasos: una pregunta por pantalla, botones grandes para una mano.
// La lógica (validación, IMC, calorías, armado del perfil) vive en lib/profile.js.
import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { todayISO } from '../lib/format.js'
import { APP_NAME } from '../lib/brand.js'
import { SEXES, GOALS, LEVELS, LIMITS, fieldError, buildProfile, applyProfile, bmi, bmiCategory, calories, proteinG } from '../lib/profile.js'
import { tap, success } from '../lib/haptics.js'
import Icon from '../components/Icon.jsx'
import ProgressRing from '../components/ProgressRing.jsx'

function Choice({ options, value, onPick }) {
  return <div className="ob-choices">
    {options.map(o => (
      <button key={o.value} className={'ob-choice press' + (value === o.value ? ' on' : '')}
        onClick={() => { tap(); onPick(o.value) }}>
        {o.icon && <span className="ob-choice-i"><Icon name={o.icon} /></span>}
        <span className="ob-choice-t">{o.label}{o.hint && <small>{o.hint}</small>}</span>
        {value === o.value && <Icon name="checkCircle" className="ob-choice-ok" />}
      </button>
    ))}
  </div>
}

function BigNumber({ value, onChange, unit, step = 1, min, max, decimals = 0 }) {
  const clamp = v => Math.max(min, Math.min(max, Math.round(v * 10 ** decimals) / 10 ** decimals))
  const bump = d => { tap(); onChange(clamp((value ?? min) + d)) }
  return <div className="ob-num">
    <button className="ob-pm press" onClick={() => bump(-step)} aria-label="menos"><Icon name="minus" /></button>
    <div className="ob-num-v">
      <input inputMode={decimals ? 'decimal' : 'numeric'} value={value ?? ''}
        onChange={e => { const n = parseFloat(e.target.value.replace(',', '.')); onChange(Number.isFinite(n) ? n : null) }} />
      <span>{unit}</span>
    </div>
    <button className="ob-pm press" onClick={() => bump(step)} aria-label="más"><Icon name="plus" /></button>
  </div>
}

export default function Onboarding() {
  const update = useStore(s => s.update)
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const [a, setA] = useState({ name: '', sex: null, age: 25, heightCm: 170, weightKg: 70, targetKg: null, goal: null, level: null, daysPerWeek: 3 })
  const set = (k, v) => setA(p => ({ ...p, [k]: v }))

  const steps = [
    { key: null, title: `Bienvenido a ${APP_NAME}`, sub: 'Tu gym en el bolsillo. Te hago unas preguntas rápidas para armar tu perfil.',
      body: <div className="ob-hero"><span className="ob-logo pop"><Icon name="dumbbell" /></span></div> },
    { key: 'name', title: '¿Cómo te llamás?', sub: 'Así te saludo cuando abrís la app.',
      body: <input className="ob-text" autoFocus placeholder="Tu nombre" value={a.name} maxLength={40}
        onChange={e => set('name', e.target.value)} onKeyDown={e => e.key === 'Enter' && next()} /> },
    { key: 'sex', title: 'Sexo', sub: 'Para calcular tus calorías y el mapa muscular.',
      body: <Choice options={SEXES} value={a.sex} onPick={v => set('sex', v)} /> },
    { key: 'age', title: '¿Cuántos años tenés?', body: <BigNumber value={a.age} onChange={v => set('age', v)} unit="años" min={LIMITS.age[0]} max={LIMITS.age[1]} /> },
    { key: 'heightCm', title: '¿Cuánto medís?', body: <BigNumber value={a.heightCm} onChange={v => set('heightCm', v)} unit="cm" min={LIMITS.heightCm[0]} max={LIMITS.heightCm[1]} /> },
    { key: 'weightKg', title: '¿Cuánto pesás?', sub: 'Lo anoto como tu primer registro de peso.',
      body: <BigNumber value={a.weightKg} onChange={v => set('weightKg', v)} unit="kg" step={0.5} decimals={1} min={LIMITS.weightKg[0]} max={LIMITS.weightKg[1]} /> },
    { key: 'goal', title: '¿Cuál es tu objetivo?', body: <Choice options={GOALS} value={a.goal} onPick={v => set('goal', v)} /> },
    { key: 'targetKg', title: '¿Peso objetivo?', sub: 'Opcional. Podés saltearlo.',
      body: <>
        <BigNumber value={a.targetKg ?? a.weightKg} onChange={v => set('targetKg', v)} unit="kg" step={0.5} decimals={1} min={LIMITS.weightKg[0]} max={LIMITS.weightKg[1]} />
        <button className="ob-skip" onClick={() => { set('targetKg', null); next(true) }}>Saltear</button>
      </> },
    { key: 'level', title: 'Tu nivel', body: <Choice options={LEVELS} value={a.level} onPick={v => set('level', v)} /> },
    { key: 'daysPerWeek', title: '¿Cuántos días por semana vas a entrenar?',
      body: <div className="ob-days">{[1, 2, 3, 4, 5, 6, 7].map(d => (
        <button key={d} className={'ob-day press' + (a.daysPerWeek === d ? ' on' : '')} onClick={() => { tap(); set('daysPerWeek', d) }}>{d}</button>
      ))}</div> },
    { key: 'summary', title: `¡Listo, ${a.name.trim() || 'bro'}!`, sub: 'Este es tu punto de partida.', body: <Summary a={a} /> },
  ]
  const st = steps[i]
  const err = st.key && st.key !== 'summary' ? fieldError(st.key, a[st.key]) : null
  const last = i === steps.length - 1

  function next(skipCheck) {
    if (!skipCheck && err) return
    if (last) return finish()
    tap(); setDir(1); setI(i + 1)
  }
  function back() { if (i > 0) { tap(); setDir(-1); setI(i - 1) } }
  function finish() {
    const p = buildProfile(a)
    success()
    update(S => { applyProfile(S, p, todayISO()) })
  }

  return <div className="ob">
    <div className="ob-top">
      {i > 0 ? <button className="iconbtn" onClick={back} aria-label="Atrás"><Icon name="chevronLeft" /></button> : <span style={{ width: 36 }} />}
      <div className="ob-bar"><div className="ob-bar-fill" style={{ width: `${(i / (steps.length - 1)) * 100}%` }} /></div>
      <span className="ob-count">{i + 1}/{steps.length}</span>
    </div>
    <div className={'ob-step ' + (dir > 0 ? 'in-r' : 'in-l')} key={i}>
      <h1 className="ob-h">{st.title}</h1>
      {st.sub && <p className="ob-sub">{st.sub}</p>}
      <div className="ob-body">{st.body}</div>
    </div>
    <div className="ob-foot">
      {err && st.key !== 'name' && st.key !== 'sex' && st.key !== 'goal' && st.key !== 'level' && <div className="ob-err">{err}</div>}
      <button className="btn primary ob-cta press" disabled={!!err} onClick={() => next()}>
        {i === 0 ? 'Empezar' : last ? 'Crear mi usuario' : 'Siguiente'}
        <Icon name={last ? 'check' : 'chevronRight'} />
      </button>
    </div>
  </div>
}

function Summary({ a }) {
  const b = bmi(a.weightKg, a.heightCm)
  const kc = calories(a)
  const prot = proteinG(a)
  const pct = b ? Math.max(0, Math.min(1, (b - 15) / 20)) : 0
  return <div className="ob-sum">
    <div className="ob-sum-ring">
      <ProgressRing value={pct} size={150} stroke={12}>
        <div className="ring-big">{b ?? '—'}</div><div className="ring-sm">IMC · {bmiCategory(b)}</div>
      </ProgressRing>
    </div>
    <div className="ob-sum-grid">
      <div className="card ob-stat"><span>Mantenimiento</span><b>{kc?.maintenance ?? '—'}</b><small>kcal/día</small></div>
      <div className="card ob-stat"><span>Tu meta</span><b className="accent">{kc?.target ?? '—'}</b><small>kcal/día</small></div>
      <div className="card ob-stat"><span>Proteína</span><b>{prot ?? '—'}</b><small>g/día</small></div>
      <div className="card ob-stat"><span>Entreno</span><b>{a.daysPerWeek}</b><small>días/semana</small></div>
    </div>
    <p className="ob-note">Son estimaciones orientativas, no reemplazan a un profesional.</p>
  </div>
}
