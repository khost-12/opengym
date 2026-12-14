import { describe, it, expect } from 'vitest'
import { ringGeometry, clamp01, weekProgress, workoutProgress } from './ring.js'

describe('ring', () => {
  it('geometría del anillo', () => {
    const g = ringGeometry(100, 10, 0.25)
    expect(g.r).toBe(45)
    expect(g.offset).toBeCloseTo(g.c * 0.75)
    expect(ringGeometry(100, 10, 2).offset).toBe(0)
    expect(clamp01(NaN)).toBe(0)
  })
  it('progreso semanal con plan', () => {
    // miércoles 16/12/2026; plan lunes(1), miércoles(3), viernes(5)
    const S = { week: { 1: 'a', 3: 'a', 5: 'a' }, routines: [{ id: 'a' }], dayPlan: {},
      workouts: [{ d: '2026-12-14' }, { d: '2026-12-16' }, { d: '2026-12-10' }] }
    const p = weekProgress(S, new Date('2026-12-16T15:00:00'))
    expect(p).toMatchObject({ done: 2, goal: 3 })
    expect(p.value).toBeCloseTo(2 / 3)
  })
  it('sin plan usa los días del perfil', () => {
    const S = { workouts: [{ d: '2026-12-14' }], profile: { daysPerWeek: 4 } }
    expect(weekProgress(S, new Date('2026-12-16T15:00:00')).goal).toBe(4)
    expect(weekProgress({ workouts: [] }, new Date('2026-12-16T15:00:00')).goal).toBe(3)
  })
  it('progreso del entreno', () => {
    expect(workoutProgress({ entries: [{ sets: [{ done: true }, {}] }, { sets: [{ done: true }, {}] }] }).value).toBe(0.5)
    expect(workoutProgress(null)).toEqual({ done: 0, total: 0, value: 0 })
  })
})
