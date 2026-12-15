import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

describe('press feedback', () => {
  it('declares the two press tokens', () => {
    expect(read('index.css')).toMatch(/--press-sm:\.94; --press-lg:\.98;/)
  })
  for (const f of ['index.css', 'gymbro.css']) {
    it(`${f}: every :active shrink uses a token, not its own number`, () => {
      const literal = [...read(f).matchAll(/:active[^{]*\{[^}]*scale\((\.[0-9]+)\)/g)].map(m => m[0])
      expect(literal).toEqual([])
    })
  }
})
