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

describe('accent used as text (default lime accent)', () => {
  const darkGreen = dark.green
  const lightText = tokens(css, ':root[data-theme="light"][data-accent="lime"]')['acc-text']
  it('dark: green text on the black background and on cards', () => {
    expect(contrast(darkGreen, dark.bg)).toBeGreaterThanOrEqual(AA)
    expect(contrast(darkGreen, dark.surface)).toBeGreaterThanOrEqual(AA)
  })
  it('light: darker green text on white and on the grey background', () => {
    expect(contrast(lightText, light.surface)).toBeGreaterThanOrEqual(AA)
    expect(contrast(lightText, light.bg)).toBeGreaterThanOrEqual(AA)
  })
  it('light: filled green buttons use black labels', () => {
    expect(tokens(css, ':root[data-theme="light"][data-accent="teal"]')['on-acc']).toBe('#000')
    expect(contrast('#000000', light.green)).toBeGreaterThanOrEqual(AA)
  })
})
