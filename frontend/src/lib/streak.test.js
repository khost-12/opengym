import { describe, it, expect } from 'vitest'
import { currentStreak, bestStreak, lastDays, isMilestone, nextMilestone, streakGrew } from './streak.js'

const W = ds => ds.map(d => ({ d }))
const today = new Date('2026-12-16T18:00:00') // miércoles

describe('racha sin plan (margen de 2 días)', () => {
  it('cero sin entrenos', () => { expect(currentStreak({ workouts: [] }, today)).toBe(0) })
  it('cuenta días entrenados con huecos cortos', () => {
    const S = { workouts: W(['2026-12-10', '2026-12-12', '2026-12-13', '2026-12-15']) }
    expect(currentStreak(S, today)).toBe(4)   // hoy no fue todavía: no corta
  })
  it('un hueco de 3 días corta', () => {
    const S = { workouts: W(['2026-12-09', '2026-12-13', '2026-12-16']) }
    expect(currentStreak(S, today)).toBe(2)
  })
})

describe('racha con plan semanal', () => {
  // plan: lunes(1), miércoles(3), viernes(5)
  const plan = { week: { 1: 'a', 3: 'a', 5: 'a' }, routines: [{ id: 'a' }] }
  it('los descansos del plan no cortan', () => {
    const S = { ...plan, workouts: W(['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16']) }
    expect(currentStreak(S, today)).toBe(5)
  })
  it('faltar un día planificado corta', () => {
    const S = { ...plan, workouts: W(['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16']) }
    expect(currentStreak(S, today)).toBe(2) // faltó el viernes 11
    expect(bestStreak(S, today)).toBe(2)
  })
  it('mejor racha histórica', () => {
    const S = { ...plan, workouts: W(['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-12-16']) }
    expect(bestStreak(S, today)).toBe(4)
    expect(currentStreak(S, today)).toBe(1)
  })
})

describe('puntitos e hitos', () => {
  it('últimos 7 días', () => {
    const S = { workouts: W(['2026-12-15']) }
    const d = lastDays(S, today)
    expect(d).toHaveLength(7)
    expect(d[6]).toMatchObject({ d: '2026-12-16', status: 'today' })
    expect(d[5].status).toBe('done')
    expect(d[0].status).toBe('miss')
  })
  it('hitos', () => {
    expect(isMilestone(7)).toBe(true)
    expect(isMilestone(8)).toBe(false)
    expect(nextMilestone(8)).toBe(14)
  })
})

describe('streakGrew', () => {
  it('only when the streak went up since it was last seen', () => {
    expect(streakGrew(4, 5)).toBe(true)
    expect(streakGrew(5, 5)).toBe(false)
    expect(streakGrew(5, 0)).toBe(false)
    expect(streakGrew(null, 5)).toBe(false)
  })
})
