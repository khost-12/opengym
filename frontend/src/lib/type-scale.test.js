import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { SCALE, stepFor, NON_TEXT } from './type-scale.js'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

describe('type scale', () => {
  it('maps old sizes to the nearest step, ties going up', () => {
    expect(stepFor(13)).toBe('sm')
    expect(stepFor(17)).toBe('md')
    expect(stepFor(18)).toBe('lg')
    expect(stepFor(24)).toBe('xl')
    expect(stepFor(10)).toBe('xs')
  })
  it('index.css declares every step', () => {
    const css = read('index.css')
    for (const [k, v] of Object.entries(SCALE)) expect(css).toContain(`--fs-${k}:${v}px`)
  })
  for (const f of ['index.css', 'gymbro.css']) {
    it(`${f}: running text only uses the scale`, () => {
      const bad = []
      for (const m of read(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (NON_TEXT.test(m[1])) continue
        for (const fs of m[2].matchAll(/font-size: ?([0-9.]+)px/g)) if (+fs[1] < 52) bad.push(m[1].trim() + ' ' + fs[0])
      }
      expect(bad).toEqual([])
    })
  }
})
