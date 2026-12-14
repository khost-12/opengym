import { describe, it, expect } from 'vitest'
import { APP_NAME, DEFAULT_LANG, DEFAULT_ACCENT } from './brand.js'
import { ACCENTS } from './format.js'

describe('brand', () => {
  it('se llama Gym-Bro, en español y con acento verde', () => {
    expect(APP_NAME).toBe('Gym-Bro')
    expect(DEFAULT_LANG).toBe('es')
    expect(ACCENTS[DEFAULT_ACCENT]).toBe('#30d158')
  })
})
