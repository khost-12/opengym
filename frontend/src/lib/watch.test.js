import { describe, it, expect } from 'vitest'
import { summarize, mergeDays, workoutHr, readiness, weekStats, sleepVsPerformance, applySync, stepsKcal, maxHr, fmtMin, isoLocal, watchState } from './watch.js'

const T = (iso, h = 12, m = 0) => new Date(`${iso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime()

describe('summarize', () => {
  it('suma pasos y calorías por día', () => {
    const d = summarize({ steps: [[T('2026-12-14', 9), T('2026-12-14', 10), 3000], [T('2026-12-14', 18), T('2026-12-14', 19), 2500]], kcal: [[T('2026-12-14', 9), T('2026-12-14', 10), 120]] })
    expect(d['2026-12-14']).toMatchObject({ steps: 5500, kcal: 120 })
  })
  it('el sueño cuenta para el día en que te despertás y separa etapas', () => {
    const s = T('2026-12-13', 23), e = T('2026-12-14', 7)
    const d = summarize({ sleep: [{ s, e, stages: [[s, s + 3600000, 5], [s + 3600000, s + 4 * 3600000, 4], [s + 4 * 3600000, s + 4.5 * 3600000, 1], [s + 4.5 * 3600000, e, 6]] }] })
    expect(d['2026-12-14'].sleep).toMatchObject({ min: 450, deep: 60, light: 180, awake: 30, rem: 210 })
    expect(summarize({ sleep: [{ s, e }] })['2026-12-14'].sleep.min).toBe(480)
  })
  it('pulso en reposo: el del reloj o el 5 % más bajo si hay datos suficientes', () => {
    expect(summarize({ rest: [[T('2026-12-14', 8), 58]] })['2026-12-14'].rest).toBe(58)
    const hr = Array.from({ length: 100 }, (_, i) => [T('2026-12-14', 0, 0) + i * 60000, 55 + i])
    expect(summarize({ hr })['2026-12-14']).toMatchObject({ rest: 59, hrMax: 154 })
    expect(summarize({ hr: hr.slice(0, 10) })['2026-12-14'].rest).toBeUndefined()
  })
})

describe('mergeDays / applySync', () => {
  it('lo nuevo pisa por día y se borra lo viejo', () => {
    const m = mergeDays({ '2026-01-01': { steps: 1 }, '2026-12-13': { steps: 2 } }, { '2026-12-13': { steps: 9 } }, '2026-12-15')
    expect(m).toEqual({ '2026-12-13': { steps: 9 } })
  })
  it('guarda pulso por entreno sin tocar los entrenos', () => {
    const w = { id: 'ayer', d: '2026-12-14', start: T('2026-12-14', 18), end: T('2026-12-14', 19), entries: [{ id: 'x', sets: [] }] }
    const s = { workouts: [JSON.parse(JSON.stringify(w))] }
    const hr = Array.from({ length: 60 }, (_, i) => [w.start + i * 60000, 100 + (i % 20) * 3])
    applySync(s, { hr, steps: [[T('2026-12-14', 9), T('2026-12-14', 10), 8000]] }, T('2026-12-15', 10), 25)
    expect(s.workouts[0]).toEqual(w)
    expect(s.watch.sessions.ayer).toMatchObject({ max: 157 })
    expect(s.watch.days['2026-12-14'].steps).toBe(8000)
    expect(watchState(s).on).toBe(true)
    expect(watchState({}).days).toEqual({})
  })
})

describe('workoutHr', () => {
  it('promedio, máximo y zonas', () => {
    const w = { start: 0, end: 30 * 60000 }
    const hr = Array.from({ length: 30 }, (_, i) => [i * 60000, i < 15 ? 120 : 170])
    const r = workoutHr(w, hr, 25)
    expect(maxHr(25)).toBe(191)
    expect(r.avg).toBe(145); expect(r.max).toBe(170)
    expect(r.zones.reduce((a, b) => a + b, 0)).toBe(30)
    expect(r.zones[1]).toBe(15)   // 120/191 = 63 % → zona 2
    expect(r.zones[3]).toBe(15)   // 170/191 = 89 % → zona 4
    expect(workoutHr({ start: 0 }, hr)).toBe(null)
  })
})

describe('análisis', () => {
  const days = {}
  for (let i = 1; i <= 28; i++) days[isoLocal(T('2026-12-15') - i * 86400000)] = { rest: 60, sleep: { min: 420 }, steps: 8000 }
  it('readiness con buen y mal descanso', () => {
    expect(readiness({ ...days, '2026-12-15': { rest: 60, sleep: { min: 470 } } }, '2026-12-15').level).toBe('good')
    const low = readiness({ ...days, '2026-12-15': { rest: 68, sleep: { min: 300 } } }, '2026-12-15')
    expect(low.level).toBe('low'); expect(low.why).toMatch(/5\u00a0h\u00a000/)
    expect(readiness({}, '2026-12-15')).toBe(null)
  })
  it('promedios semanales', () => {
    expect(weekStats(days, '2026-12-15')).toMatchObject({ sleep: 420, rest: 60, steps: 8000 })
  })
  it('sueño vs rendimiento', () => {
    const ws = [['2026-12-01', 480, 11000], ['2026-12-03', 500, 10500], ['2026-12-05', 300, 9000], ['2026-12-07', 320, 9500]]
    const dd = Object.fromEntries(ws.map(([d, m]) => [d, { sleep: { min: m } }]))
    const r = sleepVsPerformance(ws.map(([d, , vol]) => ({ d, vol, routineId: 'a' })), dd)
    expect(r.enough).toBe(true); expect(r.diff).toBe(16)
    expect(sleepVsPerformance([], {}).enough).toBe(false)
  })
  it('kcal de pasos y formato', () => {
    expect(stepsKcal(10000, 70)).toBe(350)
    expect(fmtMin(452)).toBe('7\u00a0h\u00a032')
  })
})

import { syncWindow, shouldAutoSync } from './watch.js'
describe('sincronización', () => {
  it('ventana y frecuencia', () => {
    const now = T('2026-12-15', 10)
    expect(syncWindow(0, now).start).toBe(now - 30 * 86400000)
    expect(syncWindow(now - 3600000, now).start).toBe(now - 3600000 - 2 * 86400000)
    expect(shouldAutoSync({ on: true, lastSync: now - 60000 }, now)).toBe(false)
    expect(shouldAutoSync({ on: true, lastSync: now - 3600000 }, now)).toBe(true)
    expect(shouldAutoSync({}, now)).toBe(false)
  })
})
