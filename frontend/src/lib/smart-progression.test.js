import { describe, it, expect } from 'vitest'
import { suggestSet, rirAdjust, deloadCheck, trainingWeeks, startDeload, snoozeDeload, isDeloadActive, deloadSets } from './smart-progression.js'

describe('sugerencia por serie con RIR', () => {
  it('sube según lo que sobró', () => {
    expect(suggestSet({ w: 40, r: 12, rir: 3 }, 12, 2.5)).toMatchObject({ w: 45, steps: 2 })
    expect(suggestSet({ w: 40, r: 12, rir: 2 }, 12, 2.5)).toMatchObject({ w: 42.5, steps: 1 })
    expect(suggestSet({ w: 40, r: 12, rir: 0 }, 12, 2.5)).toMatchObject({ w: 40, steps: 0 })
    expect(suggestSet({ w: 40, r: 12 }, 12, 2.5)).toMatchObject({ w: 42.5, steps: 1 })
    expect(suggestSet({ w: 40, r: 12, rpe: 8 }, 12, 2.5).steps).toBe(1)
  })
  it('mantiene o baja si faltaron reps', () => {
    expect(suggestSet({ w: 40, r: 10, rir: 0 }, 12, 2.5)).toMatchObject({ w: 40, steps: 0 })
    expect(suggestSet({ w: 40, r: 7, rir: 0 }, 12, 2.5)).toMatchObject({ w: 37.5, steps: -1 })
    expect(suggestSet({ w: 0, r: 12 }, 12, 2.5)).toBeNull()
  })
  it('ajusta la receta clásica', () => {
    const p = { kind: 'up', weight: 42.5 }
    expect(rirAdjust(p, [{ rir: 0 }, { rir: 1 }], 2.5)).toMatchObject({ kind: 'hold', weight: 40 })
    expect(rirAdjust(p, [{ rir: 4 }, { rir: 4 }], 2.5)).toMatchObject({ weight: 45 })
    expect(rirAdjust(p, [{ rir: 2 }, { rir: 2 }], 2.5)).toBe(p)
    expect(rirAdjust(p, [{}], 2.5)).toBe(p)
  })
})

const weeksOf = (n, end, rir) => Array.from({ length: n }, (_, i) => {
  const d = new Date(end); d.setDate(d.getDate() - i * 7)
  const iso = d.toISOString().slice(0, 10)
  return { d: iso, entries: [{ sets: Array.from({ length: 4 }, () => ({ done: true, rir })) }] }
})
const now = new Date('2026-12-16T12:00:00')

describe('descarga', () => {
  it('cuenta semanas seguidas', () => {
    expect(trainingWeeks({ workouts: weeksOf(4, now, 2) }, now)).toBe(4)
  })
  it('recomienda por cansancio acumulado', () => {
    expect(deloadCheck({ workouts: weeksOf(4, now, 0) }, now).due).toBe(false)
    expect(deloadCheck({ workouts: weeksOf(5, now, 0) }, now).due).toBe(true)
    expect(deloadCheck({ workouts: weeksOf(5, now, 3) }, now).due).toBe(false)
    expect(deloadCheck({ workouts: weeksOf(8, now, 3) }, now).due).toBe(true)
  })
  it('posponer y activar', () => {
    const S = { workouts: weeksOf(8, now, 3) }
    snoozeDeload(S, now)
    expect(deloadCheck(S, now)).toMatchObject({ due: false, snoozed: true })
    startDeload(S, now)
    expect(isDeloadActive(S, now)).toBe(true)
    expect(isDeloadActive(S, new Date('2026-12-30T12:00:00'))).toBe(false)
    expect(trainingWeeks(S, new Date('2026-12-30T12:00:00'))).toBe(0)
  })
  it('series de descarga', () => {
    const s = deloadSets([{ w: 100, r: 5 }, { w: 100, r: 5 }, { w: 100, r: 5 }, { w: 0, r: 10 }])
    expect(s).toHaveLength(3)
    expect(s[0].w).toBe(90)
    expect(deloadSets([{ w: 50 }, { w: 50 }])).toHaveLength(2)
  })
})
describe('texto de la sugerencia', () => {
  it('dice cuánto sube', () => {
    expect(suggestSet({ w: 40, r: 12, rir: 3 }, 12, 2.5).why).toBe('Te sobraron 3 reps: +5 kg')
    expect(suggestSet({ w: 40, r: 7, rir: 0 }, 12, 2.5).why).toBe('Faltaron 5 reps: −2,5 kg')
  })
})
