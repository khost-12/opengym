import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { contrast, tokens, parseColor } from './contrast.js'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const dark = tokens(css, ':root')
const light = { ...dark, ...tokens(css, ':root[data-theme="light"]') }
const AA = 4.5

describe('contrast helpers', () => {
  it('black on white is 21:1', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
  })
  it('reads rgba', () => {
    expect(parseColor('rgba(10,20,30,.5)')).toEqual([10, 20, 30, 0.5])
  })
})

for (const [name, T] of [['dark', dark], ['light', light]]) {
  describe(`${name} theme text is readable (WCAG AA ${AA}:1)`, () => {
    for (const fg of ['label', 'label-2', 'label-3']) {
      for (const bg of ['bg', 'surface', 'surface-2']) {
        it(`--${fg} on --${bg}`, () => {
          expect(contrast(T[fg], T[bg])).toBeGreaterThanOrEqual(AA)
        })
      }
    }
  })
}
