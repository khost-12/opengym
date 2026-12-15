import { describe, it, expect } from 'vitest'
import { TONE, readinessTone, trendTone } from './tone.js'

describe('tone', () => {
  it('a normal readiness day is neutral, not a warning', () => {
    expect(readinessTone('ok')).toBe('neutral')
    expect(readinessTone('good')).toBe('good')
    expect(readinessTone('low')).toBe('warn')
    expect(readinessTone(undefined)).toBe(null)
  })
  it('trend respects which direction is better', () => {
    expect(trendTone(10)).toBe('good')
    expect(trendTone(-10)).toBe('warn')
    expect(trendTone(1, -1)).toBe('warn')
    expect(trendTone(-3, -1)).toBe('good')
    expect(trendTone(0)).toBe('neutral')
  })
  it('every tone maps to a CSS token', () => {
    for (const k of ['good', 'neutral', 'warn', 'bad']) expect(TONE[k]).toMatch(/^var\(--/)
  })
})
