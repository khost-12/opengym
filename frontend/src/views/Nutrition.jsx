// Gym-Bro — Nutrición: cuánto gastaste hoy (perfil + entrenos) y cuánto comiste.
import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { todayISO, fmtDate, fmtNum } from '../lib/format.js'
import { dayBudget, dayEntries, totals, addEntry, removeEntry, copyMeal, foodEntry, manualEntry, saveCustomFood, nutritionPrefs, shiftDay, MEALS, LIFESTYLES, GOAL_TEXT } from '../lib/nutrition.js'
import { searchFoods } from '../lib/foods.js'
import ProgressRing from '../components/ProgressRing.jsx'
import Icon from '../components/Icon.jsx'
import { Button, SearchField, NumberField, TextField, Section, SelectRow, Row } from '../components/ui.jsx'
import { vibrate } from '../lib/haptics.js'

const ui = () => useUI.getState()
const k = n => Math.round(n).toLocaleString('es-AR')

export default function Nutrition() {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [d, setD] = useState(todayISO())
  const isToday = d === todayISO()
  const B = dayBudget(S, d)
  const entries = dayEntries(S, d)
  const T = totals(entries)
  const prefs = nutritionPrefs(S)
  const left = B ? B.target - T.kcal : 0
  const pct = B ? T.kcal / B.target : 0
  const ringColor = pct > 1.1 ? 'var(--orange)' : 'var(--acc)'

  const add = meal => foodPicker(meal, entry => { update(s => { addEntry(s, d, entry) }); vibrate('tap') })
  const del = e => ui().openSheet(close => <>
    <h3>{e.name}</h3>
    <div className="small dim" style={{ marginBottom: 14 }}>{e.g ? e.g + ' g · ' : ''}{k(e.kcal)} kcal · P {fmtNum(e.p)} · C {fmtNum(e.c)} · G {fmtNum(e.f)}</div>
    <Button variant="danger" icon="trash" onClick={() => { update(s => { removeEntry(s, d, e.id) }); close() }}>Borrar</Button>
    <div style={{ height: 8 }} />
    <Button onClick={close}>Cancelar</Button>
  </>)

  return <div className="narrow">
    <div className="hdr">
      <div><h1>Nutrición</h1><div className="sub">{isToday ? 'Hoy' : fmtDate(d, true)}</div></div>
      <div className="row" style={{ gap: 8 }}>
        <button className="iconbtn" aria-label="Día anterior" onClick={() => setD(x => shiftDay(x, -1))}><Icon name="chevronLeft" /></button>
        <button className="iconbtn" aria-label="Día siguiente" disabled={isToday} style={isToday ? { opacity: .35 } : null} onClick={() => !isToday && setD(x => shiftDay(x, 1))}><Icon name="chevronRight" /></button>
      </div>
    </div>

    {!B ? <div className="card"><div className="dim">Completá tu peso, altura y edad en Ajustes → Perfil para calcular tu gasto diario.</div></div> : <>
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <ProgressRing value={Math.min(1, pct)} size={132} stroke={11} color={ringColor}>
          <div className="ring-big" style={{ fontSize: 'var(--fs-xl)' }}>{k(Math.abs(left))}</div>
          <div className="ring-sm">{left >= 0 ? 'kcal restantes' : 'kcal de más'}</div>
        </ProgressRing>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="small dim">Comiste</div>
          <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>{k(T.kcal)} <span className="small dim">/ {k(B.target)} kcal</span></div>
          {[['Proteína', T.p, B.macros.p, 'var(--acc)'], ['Carbos', T.c, B.macros.c, 'var(--blue)'], ['Grasas', T.f, B.macros.f, 'var(--yellow)']].map(([n, v, goal, col]) =>
            <div key={n} style={{ marginTop: 8 }}>
              <div className="row between small"><span>{n}</span><span className="dim">{Math.round(v)} / {goal} g</span></div>
              <div style={{ height: 6, borderRadius: 3, background: 'var(--surface-2)', overflow: 'hidden' }}>
                <div style={{ width: Math.min(100, goal ? v / goal * 100 : 0) + '%', height: '100%', background: col, borderRadius: 3, transition: 'width .5s' }} />
              </div>
            </div>)}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: 8 }}>Gasto estimado {isToday ? 'de hoy' : 'del día'}</h2>
        <div className="row between"><span className="dim">Metabolismo basal ({fmtNum(B.kg)} kg)</span><span>{k(B.basal)}</span></div>
        <div className="row between"><span className="dim">{B.dailySource === 'watch' ? `Pasos del reloj (${k(B.steps)})` : `Actividad diaria (${LIFESTYLES.find(l => l.value === prefs.lifestyle).label.toLowerCase()})`}</span><span>{k(B.daily)}</span></div>
        <div className="row between"><span className="dim">Entreno{B.workouts > 1 ? 's' : ''} registrado{B.workouts > 1 ? 's' : ''}</span><span style={{ color: B.training ? 'var(--acc)' : undefined }}>{B.training ? '+' + k(B.training) : '—'}</span></div>
        <div className="row between" style={{ borderTop: '1px solid var(--sep)', marginTop: 6, paddingTop: 6, fontWeight: 600 }}><span>Total</span><span>{k(B.total)} kcal</span></div>
        <div className="small dim" style={{ marginTop: 6 }}>{prefs.kcalGoal ? 'Meta fijada a mano.' : `Meta: ${GOAL_TEXT[S.profile?.goal] || 'Mantenimiento'}`}. Es una estimación: ajustala si en 2–3 semanas tu peso no va hacia donde querés.</div>
      </div>
    </>}

    {MEALS.map(m => {
      const list = entries.filter(e => e.meal === m.id)
      const sum = totals(list).kcal
      const yest = dayEntries(S, shiftDay(d, -1)).filter(e => e.meal === m.id)
      return <div key={m.id} className="card">
        <div className="row between" style={{ marginBottom: list.length ? 6 : 0 }}>
          <h2 style={{ margin: 0 }}>{m.label}{sum ? <span className="small dim" style={{ fontWeight: 400 }}> · {k(sum)} kcal</span> : null}</h2>
          <div className="row" style={{ gap: 6 }}>
            {!list.length && yest.length > 0 && <button className="chip" onClick={() => { update(s => { copyMeal(s, shiftDay(d, -1), d, m.id) }); vibrate('tap'); ui().toast('Copiado de ayer') }}>Igual que ayer</button>}
            <button className="iconbtn" aria-label={'Agregar a ' + m.label} onClick={() => add(m.id)} style={{ background: 'var(--acc)', color: '#000' }}><Icon name="plus" /></button>
          </div>
        </div>
        {list.map(e => <div key={e.id} className="row between" style={{ padding: '8px 0', borderTop: '1px solid var(--sep)', cursor: 'pointer' }} onClick={() => del(e)}>
          <div style={{ minWidth: 0 }}><div>{e.name}</div><div className="small dim">{e.g ? e.g + ' g · ' : ''}P {Math.round(e.p)} · C {Math.round(e.c)} · G {Math.round(e.f)}</div></div>
          <div style={{ fontWeight: 600, flex: 'none' }}>{k(e.kcal)}</div>
        </div>)}
      </div>
    })}

    <Section title="Ajustes de nutrición">
      <SelectRow icon="figureRun" iconTint="var(--teal)" title="Actividad fuera del gym" sheetTitle="Actividad fuera del gym"
        value={prefs.lifestyle} onChange={v => update(s => { s.nutrition = { ...(s.nutrition || {}), lifestyle: v } })}
        options={LIFESTYLES.map(l => ({ value: l.value, label: l.label, subtitle: l.hint }))} />
      <Row icon="target" iconTint="var(--purple)" title="Meta de calorías" value={prefs.kcalGoal ? k(prefs.kcalGoal) + ' kcal' : 'Automática'} accessory="chevron"
        onClick={() => goalSheet(prefs.kcalGoal, B?.total, v => update(s => { s.nutrition = { ...(s.nutrition || {}), kcalGoal: v || null } }))} />
    </Section>
    <div style={{ height: 20 }} />
  </div>
}

function goalSheet(cur, auto, onSave) {
  ui().openSheet(close => <GoalSheet cur={cur} auto={auto} onSave={v => { onSave(v); close() }} />)
}
function GoalSheet({ cur, auto, onSave }) {
  const [v, setV] = useState(cur || auto || 2000)
  return <>
    <h3>Meta de calorías</h3>
    <div className="small dim" style={{ marginBottom: 12 }}>Dejala en automática para que siga tu peso y tus entrenos.</div>
    <NumberField value={v} decimal={false} onChange={setV} className="ob-text" style={{ textAlign: 'center' }} />
    <div style={{ height: 12 }} />
    <Button variant="primary" onClick={() => onSave(Math.max(1000, Math.min(6000, v || 0)))}>Guardar {k(v || 0)} kcal</Button>
    <div style={{ height: 8 }} />
    <Button onClick={() => onSave(null)}>Volver a automática</Button>
  </>
}

/* ---------- elegir un alimento ---------- */
export function foodPicker(meal, onAdd) {
  ui().openSheet(close => <FoodPicker meal={meal} close={close} onAdd={e => { onAdd(e); close() }} />)
}
function FoodPicker({ meal, close, onAdd }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [q, setQ] = useState('')
  const [pick, setPick] = useState(null)
  const [manual, setManual] = useState(false)
  const label = MEALS.find(m => m.id === meal)?.label
  if (pick) return <Portion food={pick} meal={meal} back={() => setPick(null)} onAdd={onAdd} />
  if (manual) return <Manual meal={meal} back={() => setManual(false)} onAdd={onAdd} onSaveFood={f => { let saved; update(s => { saved = saveCustomFood(s, f) }); return saved }} />
  const list = searchFoods(q, S.foods || [], S.foodRecent || []).slice(0, 40)
  return <>
    <h3>Agregar a {label}</h3>
    <SearchField value={q} onChange={e => setQ(e.target.value)} onClear={() => setQ('')} placeholder="Buscar: pollo, arroz, banana…" autoFocus />
    <div className="sect-b" style={{ marginTop: 10, maxHeight: '48vh', overflowY: 'auto' }}>
      {list.map(f => <button key={f.id} className="lrow tap" onClick={() => setPick(f)}>
        <span className="lrow-m"><span className="lrow-t">{f.name}</span><span className="lrow-s">{f.custom ? "Mío · 1 porción" : `${f.portionName} (${f.portion} g)`} · {Math.round(f.kcal * f.portion / 100)} kcal</span></span>
        <Icon name="plus" className="lrow-c" />
      </button>)}
      {!list.length && <div className="dim" style={{ padding: 14 }}>No está en la lista. Cargalo a mano abajo.</div>}
    </div>
    <div style={{ height: 10 }} />
    <Button icon="pencil" onClick={() => setManual(true)}>Cargar a mano</Button>
  </>
}

function Portion({ food, meal, back, onAdd }) {
  const [g, setG] = useState(food.portion)
  const e = foodEntry(food, g, meal)
  const opts = [[food.portionName, food.portion], ['2 × ' + food.portionName.replace(/^1 /, ''), food.portion * 2], ['100 g', 100]]
  return <>
    <div className="row" style={{ gap: 8 }}><button className="iconbtn" onClick={back} aria-label="Volver"><Icon name="chevronLeft" /></button><h3 style={{ margin: 0 }}>{food.name}</h3></div>
    <div className="row" style={{ gap: 8, flexWrap: 'wrap', margin: '14px 0' }}>
      {opts.map(([n, v]) => <button key={n} className={'chip' + (g === v ? ' on' : '')} style={{ textTransform: 'none' }} onClick={() => setG(v)}>{n}</button>)}
    </div>
    <div className="ob-num">
      <button className="ob-pm" onClick={() => setG(x => Math.max(5, x - 10))}>−</button>
      <div className="ob-num-v"><NumberField value={g} decimal={false} onChange={setG} style={{ width: 110, fontSize: 'var(--fs-2xl)', textAlign: 'center', background: 'none', border: 0, color: 'inherit' }} /><span className="dim">g</span></div>
      <button className="ob-pm" onClick={() => setG(x => x + 10)}>+</button>
    </div>
    <div className="row between" style={{ margin: '6px 2px 14px' }}>
      <span style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>{k(e.kcal)} kcal</span>
      <span className="small dim">P {fmtNum(e.p)} · C {fmtNum(e.c)} · G {fmtNum(e.f)}</span>
    </div>
    <Button variant="primary" icon="plus" disabled={!(g > 0)} onClick={() => onAdd(e)}>Agregar</Button>
  </>
}

function Manual({ meal, back, onAdd, onSaveFood }) {
  const [f, setF] = useState({ name: '', kcal: 0, p: 0, c: 0, f: 0 })
  const [keep, setKeep] = useState(true)
  const set = key => v => setF(x => ({ ...x, [key]: v }))
  const ok = f.name.trim() && f.kcal > 0
  return <>
    <div className="row" style={{ gap: 8 }}><button className="iconbtn" onClick={back} aria-label="Volver"><Icon name="chevronLeft" /></button><h3 style={{ margin: 0 }}>Cargar a mano</h3></div>
    <div className="small dim" style={{ margin: '8px 0 12px' }}>Valores de la porción que comiste (mirá la etiqueta).</div>
    <TextField placeholder="Nombre (ej: tarta de jamón)" value={f.name} onChange={e => set('name')(e.target.value)} />
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
      {[['kcal', 'Calorías'], ['p', 'Proteína g'], ['c', 'Carbos g'], ['f', 'Grasas g']].map(([key, lbl]) =>
        <label key={key} className="small dim">{lbl}<NumberField value={f[key]} onChange={set(key)} className="field" /></label>)}
    </div>
    <label className="row small" style={{ gap: 8, margin: '12px 2px' }}><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} /> Guardarlo en mis alimentos</label>
    <Button variant="primary" icon="plus" disabled={!ok} onClick={() => {
      if (keep) { const saved = onSaveFood({ ...f, portion: 100, portionName: '1 porción' }); if (saved) { onAdd({ ...foodEntry(saved, 100, meal), g: 0 }); return } }
      onAdd(manualEntry(f, meal))
    }}>Agregar</Button>
  </>
}
