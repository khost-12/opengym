import { describe, it, expect } from 'vitest'
import { pct, withUnit, NBSP } from './nbsp.js'
import { fmtMin } from './watch.js'

describe('no-break units', () => {
  it('glues the percent sign to its number', () => {
    expect(pct(19)).toBe('19 %')
    expect(pct(19)).not.toContain(' ')
  })
  it('glues any unit', () => {
    expect(withUnit(60, 'lpm')).toBe('60' + NBSP + 'lpm')
  })
  it('sleep durations do not break inside "7 h 32"', () => {
    expect(fmtMin(452)).toBe('7 h 32')
  })
})
