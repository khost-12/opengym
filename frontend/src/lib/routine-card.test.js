import { describe, it, expect } from 'vitest'
import { routineCard, estMinutes, agoLabel } from './routine-card.js'

const db = { a: { bp: 'chest' }, b: { bp: 'chest' }, c: { bp: 'upper arms' }, d: { bp: 'shoulders' }, e: { bp: 'back' } }
const look = id => db[id]

describe('routine card', () => {
  it('estima minutos', () => {
    expect(estMinutes([{ sets: 3 }], 90)).toBe(Math.round((3 * 40 + 2 * 90 + 60) / 60))
    expect(estMinutes([{ sets: 1, min: 20 }])).toBe(20)
    expect(estMinutes([])).toBe(0)
  })
  it('resume la rutina', () => {
    const r = { id: 'r1', ex: [{ id: 'a', sets: 4 }, { id: 'b', sets: 3 }, { id: 'c', sets: 3 }, { id: 'd', sets: 2 }, { id: 'e', sets: 1 }] }
    const S = { week: { 1: 'r1', 4: 'r1', 2: 'x' }, restSec: 60,
      workouts: [{ d: '2026-12-01', routineId: 'r1' }, { d: '2026-12-08', routineId: 'r1' }, { d: '2026-12-10', routineId: 'x' }] }
    const c = routineCard(S, r, look)
    expect(c).toMatchObject({ exercises: 5, sets: 13, days: ['Lun', 'Jue'], lastDone: '2026-12-08', timesDone: 2 })
    expect(c.muscles).toEqual(['Pecho', 'Brazos', 'Hombros'])
  })
  it('etiqueta "hace…"', () => {
    const t = new Date('2026-12-14T09:00:00')
    expect(agoLabel('2026-12-14', t)).toBe('hoy')
    expect(agoLabel('2026-12-13', t)).toBe('ayer')
    expect(agoLabel('2026-12-10', t)).toBe('hace 4 días')
    expect(agoLabel('2026-11-16', t)).toBe('hace 4 semanas')
    expect(agoLabel(null)).toBeNull()
  })
})
