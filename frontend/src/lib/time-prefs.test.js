import { describe, it, expect } from 'vitest'
import { timePrefs, setTimePref, restAfterSet, defaultsFor, fmtTime, TIME_DEFAULTS } from './time-prefs.js'

describe('timePrefs', () => {
  it('un estado viejo (sin S.times) da los valores de siempre', () => {
    expect(timePrefs({ restSec: 120 })).toEqual({ ...TIME_DEFAULTS, restSec: 120 })
    expect(timePrefs({})).toEqual(TIME_DEFAULTS)
  })
  it('lee los tiempos guardados y descarta basura', () => {
    const p = timePrefs({ restSec: 60, times: { restExSec: 120, timedSec: 'x', prepSec: -3, reps: 12 } })
    expect(p).toMatchObject({ restSec: 60, restExSec: 120, timedSec: 45, prepSec: 0, reps: 12 })
  })
})

describe('setTimePref', () => {
  it('restSec sigue en su lugar y el resto va a S.times sin pisar otras claves', () => {
    const s = { restSec: 90, workouts: [{ id: 'ayer' }], times: { prepSec: 5 } }
    setTimePref(s, 'restSec', 75); setTimePref(s, 'timedSec', 30); setTimePref(s, 'nope', 1)
    expect(s).toEqual({ restSec: 75, workouts: [{ id: 'ayer' }], times: { prepSec: 5, timedSec: 30 } })
  })
})

describe('restAfterSet', () => {
  const prefs = { ...TIME_DEFAULTS, restSec: 90, restExSec: 120 }
  it('entre series, entre ejercicios y al final', () => {
    expect(restAfterSet({ isLastExInUnit: true, unitDone: false, isLastUnit: false }, prefs)).toBe(90)
    expect(restAfterSet({ isLastExInUnit: false, unitDone: false, isLastUnit: false }, prefs)).toBe(0)
    expect(restAfterSet({ isLastExInUnit: true, unitDone: true, isLastUnit: false }, prefs)).toBe(120)
    expect(restAfterSet({ isLastExInUnit: true, unitDone: true, isLastUnit: true }, prefs)).toBe(0)
  })
  it('con restExSec 0 se comporta como antes', () => {
    expect(restAfterSet({ isLastExInUnit: true, unitDone: true, isLastUnit: false }, TIME_DEFAULTS)).toBe(0)
  })
})

describe('defaultsFor / fmtTime', () => {
  it('usa los tiempos del usuario', () => {
    const p = { ...TIME_DEFAULTS, timedSec: 30, sets: 4, reps: 12 }
    expect(defaultsFor('time', p)).toEqual({ sets: 4, sec: 30, weight: 0, mode: 'time' })
    expect(defaultsFor('reps', p)).toEqual({ sets: 4, reps: 12, weight: 0, mode: 'reps' })
    expect(defaultsFor('cardio', p).min).toBe(20)
  })
  it('formatea', () => {
    expect([0, 45, 60, 90, 120].map(fmtTime)).toEqual(['Off', '45 s', '1 min', '1:30 min', '2 min'])
  })
})
