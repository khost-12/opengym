import { describe, it, expect } from 'vitest'
import { confettiPieces, rng, celebrationLevel } from './confetti.js'

describe('confetti', () => {
  it('rng determinístico en [0,1)', () => {
    const a = rng(3), b = rng(3)
    const xs = Array.from({ length: 50 }, () => a())
    expect(xs).toEqual(Array.from({ length: 50 }, () => b()))
    expect(xs.every(x => x >= 0 && x < 1)).toBe(true)
  })
  it('genera piezas dentro de rango', () => {
    const p = confettiPieces(30, 1)
    expect(p).toHaveLength(30)
    for (const q of p) {
      expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x).toBeLessThanOrEqual(100)
      expect(q.dur).toBeGreaterThanOrEqual(900); expect(q.size).toBeLessThanOrEqual(12)
    }
  })
  it('nivel de festejo', () => {
    expect(celebrationLevel({ prs: 1 })).toBe('pr')
    expect(celebrationLevel({ e1prs: 2 })).toBe('small')
    expect(celebrationLevel()).toBe('done')
  })
})
