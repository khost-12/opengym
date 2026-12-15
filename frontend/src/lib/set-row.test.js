import { describe, it, expect } from 'vitest'
import { setRowLayout, TOUCH } from './set-row.js'

describe('setRowLayout', () => {
  it('weight and reps fit on one line', () => {
    expect(setRowLayout({})).toEqual({ lines: 1, second: null })
  })
  it('effort goes to a second line', () => {
    expect(setRowLayout({ effort: true })).toEqual({ lines: 2, second: 'effort' })
  })
  it('a timed set puts its start button on the second line', () => {
    expect(setRowLayout({ timed: true, effort: true })).toEqual({ lines: 2, second: 'start' })
  })
  it('touch size follows the Android 48 dp minimum', () => {
    expect(TOUCH).toBeGreaterThanOrEqual(48)
  })
})
