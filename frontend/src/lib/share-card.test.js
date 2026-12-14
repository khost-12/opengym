import { describe, it, expect } from 'vitest'
import { summaryData, fmtMin, fit, drawShareCard } from './share-card.js'

const w = { name: 'Día 1 · Pecho y Bíceps', d: '2026-12-14', start: 0, end: 75 * 60000, entries: [
  { id: '0025', sets: [{ w: 40, r: 12, done: true }, { w: 50, r: 8, done: true }, { w: 50, r: 8, done: false }] },
  { id: '0705', sets: [{ sec: 30, w: 0, done: true }] },
  { id: '0308', sets: [{ w: 10, r: 10, done: false }] },
] }

describe('tarjeta para compartir', () => {
  it('resume el entreno', () => {
    const d = summaryData(w, { unit: 'kg', workouts: [{ d: '2026-12-14' }], profile: { name: 'Uriel' } }, ['0025'])
    expect(d).toMatchObject({ duration: '1 h 15 min', sets: 3, prs: 1, streak: 1, name: 'Uriel', more: 0 })
    expect(d.volume).toBe('880 kg')
    expect(d.exercises).toHaveLength(2)
    expect(d.exercises[0]).toMatchObject({ name: 'Barbell bench press', label: '2 series · 50 kg × 8', pr: true })
    expect(d.exercises[1].label).toBe('1 × 30 s')
  })
  it('formatea minutos', () => { expect(fmtMin(42 * 60000)).toBe('42 min') })
  it('recorta textos largos', () => {
    const ctx = { measureText: s => ({ width: s.length * 10 }) }
    expect(fit(ctx, 'corto', 100)).toBe('corto')
    expect(fit(ctx, 'un texto bastante largo', 100)).toBe('un texto …')
  })
  it('dibuja sin romperse', () => {
    const calls = []
    const ctx = new Proxy({ measureText: s => ({ width: s.length * 20 }), createRadialGradient: () => ({ addColorStop() {} }) },
      { get: (o, k) => (k in o ? o[k] : (...a) => calls.push(k)), set: () => true })
    drawShareCard(ctx, summaryData(w, { unit: 'kg', workouts: [] }, []))
    expect(calls.filter(c => c === 'fillText').length).toBeGreaterThan(10)
  })
})
