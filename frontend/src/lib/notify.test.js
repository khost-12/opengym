import { describe, it, expect } from 'vitest'
import { nextSet, setText, restNotification, ongoingNotification, progressOf, IDS } from './notify.js'

const active = {
  name: 'Día 1', cur: 1,
  entries: [
    { id: '0025', sets: [{ w: 40, r: 12, done: true }, { w: 40, r: 12, done: false }] },
    { id: '0314', sets: [{ w: 16, r: 10, done: true }, { w: 17.5, r: 10, done: false }] },
    { id: '0705', sets: [{ sec: 30, w: 0, done: false }] },
  ],
}

describe('notificaciones', () => {
  it('la próxima serie arranca por el ejercicio actual', () => {
    const n = nextSet(active)
    expect(n.name).toBe('Dumbbell incline bench press')
    expect(n.idx).toBe(1)
    expect(setText(n)).toBe('Dumbbell incline bench press · serie 2/2: 10 reps × 17,5 kg')
  })
  it('cuando no queda nada', () => {
    const all = { entries: [{ id: '0025', sets: [{ done: true }] }] }
    expect(nextSet(all)).toBeNull()
    expect(setText(null)).toMatch(/Terminá/)
  })
  it('series por tiempo', () => {
    expect(setText({ name: 'Plancha', idx: 0, total: 4, set: { sec: 30 } })).toBe('Plancha · serie 1/4: 30 s')
  })
  it('arma la notificación de descanso programada', () => {
    const n = restNotification(1_800_000_000_000, active, 'kg')
    expect(n.id).toBe(IDS.rest)
    expect(n.schedule.at.getTime()).toBe(1_800_000_000_000)
    expect(n.body).toMatch(/serie 2\/2/)
  })
  it('notificación fija del entreno', () => {
    expect(progressOf(active)).toEqual({ done: 2, total: 5 })
    const n = ongoingNotification(active, 'kg')
    expect(n.ongoing).toBe(true)
    expect(n.title).toBe('🏋 Día 1 · 2/5 series')
  })
})
