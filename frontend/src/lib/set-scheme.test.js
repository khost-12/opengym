import { describe, it, expect } from 'vitest'
import { parseScheme, schemeLabel, buildSchemeSets, withScheme, hasScheme, parseWeights } from './set-scheme.js'

describe('esquemas por serie', () => {
  it('entiende los formatos', () => {
    expect(parseScheme('2/2 12/8')).toEqual([12, 12, 8, 8])
    expect(parseScheme('2/2 × 12/8')).toEqual([12, 12, 8, 8])
    expect(parseScheme('2x12 + 2x8')).toEqual([12, 12, 8, 8])
    expect(parseScheme('12, 10, 8')).toEqual([12, 10, 8])
    expect(parseScheme('4x10')).toEqual([10, 10, 10, 10])
    expect(parseScheme('hola')).toBeNull()
    expect(parseScheme('2/2 12')).toBeNull()
    expect(parseScheme('')).toBeNull()
  })
  it('arma la etiqueta', () => {
    expect(schemeLabel([12, 12, 8, 8])).toBe('2×12 + 2×8')
    expect(schemeLabel([12, 10, 8])).toBe('1×12 + 1×10 + 1×8')
  })
  it('cada serie arrastra su peso', () => {
    const cfg = { repsPlan: [12, 12, 8, 8], weightPlan: [40, 40, 50, 50] }
    expect(buildSchemeSets(cfg, null).map(s => [s.w, s.r])).toEqual([[40, 12], [40, 12], [50, 8], [50, 8]])
    const last = [{ w: 42.5 }, { w: 42.5 }, { w: 52.5 }]
    expect(buildSchemeSets(cfg, last).map(s => s.w)).toEqual([42.5, 42.5, 52.5, 50])
    const up = buildSchemeSets(cfg, [{ w: 40, r: 12 }], () => ({ w: 42.5, why: "+2,5 kg" }))
    expect(up[0]).toMatchObject({ w: 42.5, hint: "+2,5 kg" })
  })
  it('normaliza la config', () => {
    const c = withScheme({ id: 'x', sets: 3, reps: 10 }, [12, 12, 8, 8], [40, 50])
    expect(c).toMatchObject({ sets: 4, reps: 12, repsPlan: [12, 12, 8, 8], weightPlan: [40, 50, 50, 50] })
    expect(hasScheme(c)).toBe(true)
    expect(hasScheme(withScheme(c, null))).toBe(false)
    expect(parseWeights('40 / 42,5')).toEqual([40, 42.5])
    expect(parseWeights('40 42.5')).toEqual([40, 42.5])
  })
})
