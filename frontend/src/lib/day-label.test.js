import { describe, it, expect } from 'vitest'
import { DAY2, dayLabel } from './day-label.js'

describe('dayLabel', () => {
  it('tells martes from miércoles', () => {
    expect(dayLabel('2026-12-15')).toBe('Ma')
    expect(dayLabel('2026-12-16')).toBe('Mi')
  })
  it('starts the array on Sunday like Date#getDay', () => {
    expect(dayLabel('2026-12-20')).toBe('Do')
    expect(new Set(DAY2).size).toBe(7)
  })
})
